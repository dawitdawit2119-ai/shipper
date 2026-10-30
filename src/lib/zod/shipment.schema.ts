import { z } from "zod";
import { containerSchema } from "./container.schema";

/* -------------------------------------------------------------------------- */
/* Enums                                                                       */
/* -------------------------------------------------------------------------- */

export const originDestinationEnum = z.enum([
  "addis_ababa",
  "adama",
  "dukem",
  "bishoftu",
  "debre_zeit",
  "hawassa",
  "shashemene",
  "djibouti",
  "djibouti_port",
]);


export const shipmentStatusEnum = z.enum([
  "created",
  "price_requested",
  "priced",
  "accepted_by_shipper",
  "rejected_by_shipper",
  "allocated",
  "ready_for_pickup",
  "in_transit",
  "delivered",
  "completed",
]);

/* -------------------------------------------------------------------------- */
/* Facility                                                                    */
/* -------------------------------------------------------------------------- */

export const facilitySchema = z.object({
  country: z.string(),
  region: z.string(),
  name: z.string(),
  address: z.string(),
  contact_name: z.string(),
  contact_phone_number: z.string(),
  contact_email: z.string().email().optional(),
});

/* -------------------------------------------------------------------------- */
/* Shipment Details (pickup & delivery REMOVED)                                */
/* -------------------------------------------------------------------------- */

export const shipmentDetailsSchema = z.object({
  bill_of_lading_number: z.string().max(100),
});

/* -------------------------------------------------------------------------- */
/* Base Shipment                                                               */
/* -------------------------------------------------------------------------- */

export const baseShipmentSchema = z.object({
  origin: originDestinationEnum,
  destination: originDestinationEnum,

  pickup_date: z.string(),
  delivery_date: z.string(),

  pickup_facility: facilitySchema.optional(),
  delivery_facility: facilitySchema.optional(),

  // ✅ ONLY bill_of_lading_number exists now
  shipment_details: shipmentDetailsSchema.optional(),

  status: shipmentStatusEnum.optional(),
});

/* -------------------------------------------------------------------------- */
/* Create Shipment                                                             */
/* -------------------------------------------------------------------------- */

export const createShipmentSchema = baseShipmentSchema.refine(
  (data) =>
    new Date(data.delivery_date).getTime() >
    new Date(data.pickup_date).getTime(),
  {
    message: "Delivery date must be after pickup date",
    path: ["delivery_date"],
  }
);

/* -------------------------------------------------------------------------- */
/* Update Shipment                                                             */
/* -------------------------------------------------------------------------- */

export const updateShipmentSchema = baseShipmentSchema.partial();

/* -------------------------------------------------------------------------- */
/* API Schemas                                                                 */
/* -------------------------------------------------------------------------- */

export const shipmentSchema = baseShipmentSchema.extend({
  id: z.number(),
  tracking_number: z.string().optional(),
  shipper_id: z.number(),
  created_at: z.string().optional(),
  updated_at: z.string().optional(),
});

export const shipmentCreateResponseSchema = z.object({
  status: z.boolean(),
  error_message: z.string().nullable(),
  success_message: z.string().nullable(),
  result: shipmentSchema,
});

export const shipmentListResponseSchema = z.object({
  status: z.boolean(),
  message: z.string().optional(),
  total: z.number(),
  page: z.number(),
  per_page: z.number(),
  pages: z.number(),
  items: z.array(shipmentSchema),
});

/* -------------------------------------------------------------------------- */
/* Shipment Tracking                                                           */
/* -------------------------------------------------------------------------- */

export const trackingEventSchema = z.object({
  status: shipmentStatusEnum,
  timestamp: z.string(),
  location: z.string().optional(),
  description: z.string().optional(),
});

export const shipmentTrackingSchema = z
  .object({
    id: z.number(),
    tracking_number: z.string().optional(),
    origin: z.string(),
    destination: z.string(),
    pickup_date: z.string(),
    delivery_date: z.string(),
    status: shipmentStatusEnum,
    current_location: z.string().optional(),
    estimated_delivery: z.string().optional(),
    tracking_events: z.array(trackingEventSchema).default([]),
    shipper_id: z.number().optional(),
    created_at: z.string().optional(),
    updated_at: z.string().optional(),
  })
  .passthrough();

export const shipmentTrackingResponseSchema = z.object({
  status: z.boolean(),
  message: z.string().optional(),
  result: shipmentTrackingSchema,
});

/* -------------------------------------------------------------------------- */
/* Ship Items                                                                  */
/* -------------------------------------------------------------------------- */

export const shipItemSchema = z
  .object({
    id: z.number(),
    ship_id: z.number(),
    transporter_id: z.number(),
    truck_id: z.number().nullable().optional(),
    driver_id: z.number().nullable().optional(),
    computed_price: z.number(),
    currency: z.string(),
    containers: z.array(containerSchema).default([]),
    deleted: z.boolean().optional(),
    created_at: z.string(),
    updated_at: z.string(),
  })
  .passthrough();

export const shipperShipItemsItemSchema = z.object({
  transporter_id: z.number(),
  ship_items: z.array(shipItemSchema),
  total_price: z.number(),
  total_containers: z.number(),
  currency: z.string(),
});

/* -------------------------------------------------------------------------- */
/* Types                                                                       */
/* -------------------------------------------------------------------------- */

export type ShipperShipItemsItem = z.infer<
  typeof shipperShipItemsItemSchema
>;

export type CreateShipmentInput = z.infer<
  typeof createShipmentSchema
>;
export type UpdateShipmentInput = z.infer<
  typeof updateShipmentSchema
>;
export type Shipment = z.infer<typeof shipmentSchema>;
export type ShipmentCreateResponse = z.infer<
  typeof shipmentCreateResponseSchema
>;
export type ShipmentListResponse = z.infer<
  typeof shipmentListResponseSchema
>;
export type Facility = z.infer<typeof facilitySchema>;
export type ShipmentDetails = z.infer<typeof shipmentDetailsSchema>;
export type ShipItem = z.infer<typeof shipItemSchema>;
export type TrackingEvent = z.infer<typeof trackingEventSchema>;
export type ShipmentTracking = z.infer<typeof shipmentTrackingSchema>;
export type ShipmentTrackingResponse = z.infer<
  typeof shipmentTrackingResponseSchema
>;

/* -------------------------------------------------------------------------- */
/* Shipment templates (repeat bookings)                                        */
/* -------------------------------------------------------------------------- */

export const templateContainerSpecSchema = z.object({
  container_size: z.enum(["twenty_feet", "forty_feet"]),
  container_type: z.enum(["dry", "reefer", "open_top", "tank"]),
  gross_weight: z.number({ error: "Gross weight is required" }).gt(0, "Gross weight must be greater than 0"),
  is_returning: z.boolean(),
  quantity: z
    .number({ error: "Quantity is required" })
    .int()
    .min(1, "At least 1")
    .max(30, "At most 30"),
});

export const shipTemplateFormSchema = z
  .object({
    name: z.string().trim().min(1, "Name is required").max(255),
    origin: originDestinationEnum,
    destination: originDestinationEnum,
    notes: z.string().max(1000).optional(),
    container_specs: z.array(templateContainerSpecSchema).max(30),
  })
  .refine((d) => d.origin !== d.destination, {
    message: "Origin and destination cannot be the same",
    path: ["destination"],
  });

export const createShipFromTemplateSchema = z
  .object({
    pickup_date: z.string().min(1, "Pickup date is required"),
    delivery_date: z.string().min(1, "Delivery date is required"),
    bill_of_lading_number: z.string().max(100).optional(),
    include_containers: z.boolean(),
    assign_clearing_agent: z.boolean(),
    insurance_declared_value: z.string().optional(),
    /** One list per container spec; empty strings become backend placeholders */
    container_numbers: z.array(z.array(z.string().max(100))),
  })
  .refine(
    (d) => new Date(d.delivery_date).getTime() >= new Date(d.pickup_date).getTime(),
    { message: "Delivery date must be on or after pickup date", path: ["delivery_date"] },
  );

export type TemplateContainerSpecInput = z.infer<typeof templateContainerSpecSchema>;
export type ShipTemplateFormInput = z.infer<typeof shipTemplateFormSchema>;
export type CreateShipFromTemplateInput = z.infer<typeof createShipFromTemplateSchema>;

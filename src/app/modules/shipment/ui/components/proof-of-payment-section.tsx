"use client";

import React, { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { FileText, Eye, Download, Upload, Calendar, User } from "lucide-react";
import { useShipItemDocuments } from "@/app/modules/shipment/server/hooks/use-ship-item-documents";
import { ProofOfPaymentSheet } from "./proof-of-payment-sheet";
import { useDocumentPreviewContext } from "@/components/providers/DocumentPreviewProvider";
import { extToMimeType } from "@/lib/utils/document-utils";
import type { ShipItemDocument } from "@/app/modules/shipment/server/types/ship-item-document";
import type { ShipItem } from "@/lib/zod/shipment.schema";

interface ProofOfPaymentSectionProps {
  activeShipmentId: number | null;
  shipItems: ShipItem[]; // Ship items for the active shipment
}

export function ProofOfPaymentSection({
  activeShipmentId,
  shipItems,
}: ProofOfPaymentSectionProps) {
  const [proofOfPaymentOpen, setProofOfPaymentOpen] = useState(false);
  const { openDocument } = useDocumentPreviewContext();

  // Get proof of payment documents for all ship items in this shipment
  const shipItemIds = shipItems?.map(item => item.id) || [];
  
  // Fetch documents for each ship item and combine them
  const { data: documents = [], isLoading } = useShipItemDocuments(
    shipItemIds[0] || 0
  );

  // Filter for proof of payment documents
  const proofOfPaymentDocs = documents.filter(
    doc => doc.document_type === "proof_of_payment"
  );

  // Handle viewing the document
  const handleViewDocument = (doc: ShipItemDocument) => {
    if (doc.presigned_url) {
      const fileName = doc.file_path.split("/").pop() || "document.pdf";
      const mimeType = extToMimeType(doc.file_ext);
      openDocument(doc.presigned_url, fileName, mimeType);
    }
  };

  // Handle downloading the document
  const handleDownloadDocument = (doc: ShipItemDocument) => {
    if (doc.presigned_url) {
      const link = document.createElement('a');
      link.href = doc.presigned_url;
      link.download = doc.file_path.split("/").pop() || "document.pdf";
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    }
  };

  if (!activeShipmentId || !shipItems || shipItems.length === 0) {
    return null;
  }

  return (
    <Card className="mb-6">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <FileText className="h-5 w-5" />
          Proof of Payment
        </CardTitle>
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <div className="space-y-4">
            <Skeleton className="h-20 w-full" />
          </div>
        ) : proofOfPaymentDocs.length === 0 ? (
          <div className="text-center py-8 border border-dashed border-muted-foreground/30 rounded-lg bg-muted/20">
            <FileText className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
            <p className="text-muted-foreground mb-4">
              No proof of payment uploaded yet
            </p>
            <Button
              onClick={() => setProofOfPaymentOpen(true)}
              className="bg-green-600 hover:bg-green-700"
            >
              <Upload className="h-4 w-4 mr-2" />
              Upload Proof of Payment
            </Button>
          </div>
        ) : (
          <div className="space-y-4">
            {proofOfPaymentDocs.map((doc) => (
              <div
                key={doc.id}
                className="border rounded-lg p-4 space-y-3"
              >
                <div className="flex items-start justify-between">
                  <div className="flex items-start gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10">
                      <FileText className="h-5 w-5 text-primary" />
                    </div>
                    <div className="space-y-1">
                      <h4 className="font-medium">
                        {doc.file_path.split("/").pop() || "payment_receipt.pdf"}
                      </h4>
                      <div className="flex items-center gap-4 text-sm text-muted-foreground">
                        <div className="flex items-center gap-1">
                          <Calendar className="h-3 w-3" />
                          Uploaded: {doc.created_at ? new Date(doc.created_at).toLocaleDateString() : "Recently"}
                        </div>
                        <div className="flex items-center gap-1">
                          <User className="h-3 w-3" />
                          by Shipper
                        </div>
                      </div>
                    </div>
                  </div>
                  <Badge variant={doc.status === 'approved' ? 'default' : 'secondary'} className="gap-1">
                    <span className={`w-2 h-2 rounded-full ${doc.status === 'approved' ? 'bg-green-500' : 'bg-yellow-500'}`}></span>
                    {doc.status.charAt(0).toUpperCase() + doc.status.slice(1)}
                  </Badge>
                </div>
                
                <div className="flex items-center gap-2 pt-2 border-t">
                  <Button 
                    variant="outline" 
                    size="sm"
                    onClick={() => handleViewDocument(doc)}
                    disabled={!doc.presigned_url}
                  >
                    <Eye className="h-4 w-4 mr-2" />
                    View
                  </Button>
                  <Button 
                    variant="outline" 
                    size="sm"
                    onClick={() => handleDownloadDocument(doc)}
                    disabled={!doc.presigned_url}
                  >
                    <Download className="h-4 w-4 mr-2" />
                    Download
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setProofOfPaymentOpen(true)}
                  >
                    <Upload className="h-4 w-4 mr-2" />
                    Replace
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}

        <ProofOfPaymentSheet
          open={proofOfPaymentOpen}
          onOpenChange={setProofOfPaymentOpen}
          shipItems={shipItems}
        />
      </CardContent>
    </Card>
  );
}

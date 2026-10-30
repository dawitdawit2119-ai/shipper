// /customs/clearing-agents, /customs/ships/{id}/clearing-agent

export interface ClearingAgentOrganization {
  id: number;
  name?: string | null;
  email?: string | null;
  phone?: string | null;
}

export interface ClearingAgentListResponse {
  status?: boolean;
  message?: string;
  items: ClearingAgentOrganization[];
  total: number;
  page: number;
  per_page: number;
  pages: number;
}

export interface ShipClearingAgent {
  id: number;
  ship_id: number;
  clearing_agent_id: number;
  clearing_agent?: ClearingAgentOrganization | null;
  assigned_by?: number | null;
  active: boolean;
  created_at: string;
  unassigned_at?: string | null;
}

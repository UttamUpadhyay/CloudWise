import type { TrafficTemplateId, WorkloadInput, WorkloadType } from "@/types/cloudwise";

export interface TrafficTemplate {
  id: TrafficTemplateId;
  name: string;
  description: string;
  defaultWorkloadType: WorkloadType;
  defaultUsers: number;
  defaultStorageGb: number;
  defaultDataTransferOutGb: number;
  defaultOsControlRequired: boolean;
  defaultDataMustStayOnCampus: boolean;
  hourlyTrafficRps: number[];
}

export const TRAFFIC_TEMPLATES: Record<TrafficTemplateId, TrafficTemplate> = {
  college_erp: {
    id: "college_erp",
    name: "College ERP",
    description: "Strong daytime campus hours (8 AM–5 PM) for attendance, grades, and fees.",
    defaultWorkloadType: "erp_portal",
    defaultUsers: 2500,
    defaultStorageGb: 250,
    defaultDataTransferOutGb: 180,
    defaultOsControlRequired: false,
    defaultDataMustStayOnCampus: true,
    hourlyTrafficRps: [
      12, 8, 6, 5, 6, 10, 25, 65,
      140, 210, 240, 220, 185, 205, 230, 195,
      150, 90, 55, 40, 35, 28, 20, 15,
    ],
  },
  ecommerce: {
    id: "ecommerce",
    name: "E-commerce",
    description: "Steady daytime browsing with a sharp evening checkout peak (7 PM–11 PM).",
    defaultWorkloadType: "ecommerce",
    defaultUsers: 5000,
    defaultStorageGb: 500,
    defaultDataTransferOutGb: 650,
    defaultOsControlRequired: false,
    defaultDataMustStayOnCampus: false,
    hourlyTrafficRps: [
      45, 30, 20, 15, 18, 25, 40, 75,
      110, 145, 165, 180, 195, 175, 170, 185,
      210, 250, 310, 380, 420, 390, 260, 120,
    ],
  },
  food_delivery: {
    id: "food_delivery",
    name: "Food Delivery",
    description: "Dual-peak curve around lunch (12 PM–2 PM) and dinner (7 PM–10 PM).",
    defaultWorkloadType: "web_app",
    defaultUsers: 3500,
    defaultStorageGb: 180,
    defaultDataTransferOutGb: 400,
    defaultOsControlRequired: false,
    defaultDataMustStayOnCampus: false,
    hourlyTrafficRps: [
      30, 18, 10, 8, 8, 12, 22, 45,
      80, 95, 120, 210, 320, 290, 160, 110,
      125, 175, 290, 410, 440, 350, 190, 85,
    ],
  },
  social_media: {
    id: "social_media",
    name: "Social Media",
    description: "Sustained afternoon-to-midnight engagement with high outbound media transfer.",
    defaultWorkloadType: "streaming_api",
    defaultUsers: 8000,
    defaultStorageGb: 1200,
    defaultDataTransferOutGb: 1500,
    defaultOsControlRequired: true,
    defaultDataMustStayOnCampus: false,
    hourlyTrafficRps: [
      180, 110, 65, 40, 35, 45, 70, 120,
      175, 210, 230, 245, 270, 260, 255, 275,
      300, 340, 390, 430, 460, 440, 370, 260,
    ],
  },
  custom: {
    id: "custom",
    name: "Custom Traffic",
    description: "Start from a flat baseline and customize all 24 hourly RPS values.",
    defaultWorkloadType: "web_app",
    defaultUsers: 1000,
    defaultStorageGb: 100,
    defaultDataTransferOutGb: 120,
    defaultOsControlRequired: false,
    defaultDataMustStayOnCampus: false,
    hourlyTrafficRps: Array(24).fill(80),
  },
};

export const DEFAULT_WORKLOAD_INPUT: WorkloadInput = {
  applicationName: "ABES Incubation Portal",
  users: TRAFFIC_TEMPLATES.college_erp.defaultUsers,
  workloadType: TRAFFIC_TEMPLATES.college_erp.defaultWorkloadType,
  storageGb: TRAFFIC_TEMPLATES.college_erp.defaultStorageGb,
  dataTransferOutGb: TRAFFIC_TEMPLATES.college_erp.defaultDataTransferOutGb,
  osControlRequired: TRAFFIC_TEMPLATES.college_erp.defaultOsControlRequired,
  dataMustStayOnCampus: TRAFFIC_TEMPLATES.college_erp.defaultDataMustStayOnCampus,
  sharedByRelatedOrgs: false,
  wantsReadyToUseSaas: false,
  hourlyTrafficRps: [...TRAFFIC_TEMPLATES.college_erp.hourlyTrafficRps],
  templateId: "college_erp",
};

export const WORKLOAD_TYPE_LABELS: Record<WorkloadType, string> = {
  web_app: "Custom Web / Mobile App",
  erp_portal: "ERP / Campus Portal",
  ecommerce: "E-Commerce Storefront",
  streaming_api: "Media / High-Traffic API",
  batch_analytics: "Batch & Data Analytics",
  collaboration_saas: "Team Collaboration / CRM",
};

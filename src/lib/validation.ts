import type { WorkloadInput, WorkloadType } from "@/types/cloudwise";

const VALID_WORKLOAD_TYPES: WorkloadType[] = [
  "web_app",
  "erp_portal",
  "ecommerce",
  "streaming_api",
  "batch_analytics",
  "collaboration_saas",
];

export interface ValidationResult {
  valid: boolean;
  errors: Record<string, string>;
}

export function validateWorkloadInput(input: Partial<WorkloadInput>): ValidationResult {
  const errors: Record<string, string> = {};

  if (!input.applicationName || typeof input.applicationName !== "string" || input.applicationName.trim().length < 2) {
    errors.applicationName = "Application name must be at least 2 characters.";
  } else if (input.applicationName.trim().length > 80) {
    errors.applicationName = "Application name must be 80 characters or fewer.";
  }

  if (typeof input.users !== "number" || !Number.isFinite(input.users) || input.users < 0) {
    errors.users = "Number of users must be 0 or greater.";
  } else if (!Number.isInteger(input.users)) {
    errors.users = "Number of users must be a whole number.";
  } else if (input.users > 10_000_000) {
    errors.users = "Number of users cannot exceed 10,000,000.";
  }

  if (!input.workloadType || !VALID_WORKLOAD_TYPES.includes(input.workloadType)) {
    errors.workloadType = "Please select a valid workload type.";
  }

  if (typeof input.storageGb !== "number" || !Number.isFinite(input.storageGb) || input.storageGb < 0) {
    errors.storageGb = "Storage requirement must be 0 GB or greater.";
  } else if (input.storageGb > 1_000_000) {
    errors.storageGb = "Storage requirement cannot exceed 1,000,000 GB.";
  }

  if (
    typeof input.dataTransferOutGb !== "number" ||
    !Number.isFinite(input.dataTransferOutGb) ||
    input.dataTransferOutGb < 0
  ) {
    errors.dataTransferOutGb = "Monthly data transfer out must be 0 GB or greater.";
  } else if (input.dataTransferOutGb > 1_000_000) {
    errors.dataTransferOutGb = "Monthly data transfer out cannot exceed 1,000,000 GB.";
  }

  if (typeof input.osControlRequired !== "boolean") {
    errors.osControlRequired = "OS-level control preference must be specified.";
  }

  if (typeof input.dataMustStayOnCampus !== "boolean") {
    errors.dataMustStayOnCampus = "Data residency preference must be specified.";
  }

  if (!Array.isArray(input.hourlyTrafficRps) || input.hourlyTrafficRps.length !== 24) {
    errors.hourlyTrafficRps = "24-hour traffic curve must contain exactly 24 hourly values.";
  } else {
    const invalidHourIndex = input.hourlyTrafficRps.findIndex(
      (rps) => typeof rps !== "number" || !Number.isFinite(rps) || rps < 0 || rps > 100_000
    );
    if (invalidHourIndex !== -1) {
      errors.hourlyTrafficRps = `Hour ${String(invalidHourIndex).padStart(2, "0")}:00 must be between 0 and 100,000 req/s.`;
    }
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
  };
}

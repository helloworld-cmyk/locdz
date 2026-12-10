import type { DriverVehicleDocument } from "@/types/driver";

import { runDriverRequest } from "../../errors";
import { getDriverVehicleOverviewAPI } from "./_shared";

export function listVehicleDocumentsAPI(): Promise<DriverVehicleDocument[]> {
  return runDriverRequest(async () => {
    const overview = await getDriverVehicleOverviewAPI();
    return overview.documents ?? [];
  });
}

import { authApi } from "@/api/method";
import type {
  DriverVehicleDocument,
  DriverVehicleRecentTrip,
  DriverVehicleResponse,
} from "@/types/driver";

export const VEHICLE_PATH = "/me/driver-vehicle";

type BackendVehicleOverviewResponse = {
  vehicle: DriverVehicleResponse | null;
  documents: {
    id: string;
    documentType: string;
    documentNumber: string | null;
    issuer: string | null;
    description: string | null;
    issuedOn: string | null;
    expiresOn: string | null;
    status: string;
  }[];
  recentTrips: {
    tripId: string;
    tripCode: string;
    routeName: string;
    departureAt: string;
    expectedArrivalAt: string;
    tripStatus: string;
    assignmentStatus: string;
  }[];
};

export type DriverVehicleOverviewResponse = {
  vehicle: DriverVehicleResponse | null;
  documents: DriverVehicleDocument[];
  recentTrips: DriverVehicleRecentTrip[];
};

export async function getDriverVehicleOverviewAPI(): Promise<DriverVehicleOverviewResponse> {
  const raw = await authApi.get<BackendVehicleOverviewResponse>(VEHICLE_PATH);
  const vehicle = raw.vehicle ?? null;
  return {
    vehicle,
    documents: (raw.documents ?? []).map((d) => ({
      id: d.id,
      type: d.documentType,
      documentNumber: d.documentNumber ?? "",
      issuer: d.issuer ?? "",
      description: d.description ?? "",
      issuedOn: d.issuedOn ?? "",
      expiresOn: d.expiresOn ?? "",
      status: d.status,
      updatedAt: "",
    })),
    recentTrips: (raw.recentTrips ?? []).map((t) => ({
      trip: {
        id: t.tripId,
        tripCode: t.tripCode,
        status: t.tripStatus,
        routeName: t.routeName,
        departureAt: t.departureAt,
        expectedArrivalAt: t.expectedArrivalAt,
      },
      vehicle: {
        id: vehicle?.id ?? "",
        plateNumber: vehicle?.plateNumber ?? "",
      },
      assignmentStatus: t.assignmentStatus,
      passengerCount: 0,
      passengers: [],
    })),
  };
}

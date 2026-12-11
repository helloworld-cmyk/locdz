import type { ScheduleTrip } from "@/types/driver";

export function makeScheduleTrip(
  overrides: Partial<ScheduleTrip> = {}
): ScheduleTrip {
  return {
    id: "trip-1",
    tripCode: "VC-1001",
    tripStatus: "SCHEDULED",
    assignmentStatus: "ASSIGNED",
    passengerCount: 5,
    departureAt: "2026-01-15T08:00:00+07:00",
    expectedArrivalAt: "2026-01-15T14:00:00+07:00",
    routeName: "Hà Nội - Vinh",
    routeCode: "HN-VINH",
    vehicleModel: "Ford Transit",
    plateNumber: "29B-12345",
    passengerCapacity: 16,
    inspectionExpiresOn: "2027-01-01",
    vehicleStatus: "ACTIVE",
    ...overrides,
  };
}

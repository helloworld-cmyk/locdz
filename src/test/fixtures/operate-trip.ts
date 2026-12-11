/* Fixture cho `normalizeOperateTrip` — dữ liệu thô backend /me/driver-trips/{id}. */

export type RawOperatePassenger = {
  id?: string;
  passengerName?: string;
  passengerPhone?: string;
  pickupAddress?: string;
  dropoffAddress?: string;
  seatCode?: string;
  fareAmount?: number;
  paymentCollected?: boolean | null;
  collectedAmount?: number | null;
  status?: string;
  passengerTripStatus?: string;
  createdAt?: string;
};

export function makePassenger(
  overrides: RawOperatePassenger = {}
): RawOperatePassenger {
  return {
    id: "ticket-1",
    passengerName: "Nguyễn Văn A",
    passengerPhone: "0912345678",
    pickupAddress: "12 Lê Lợi, Hà Nội",
    dropoffAddress: "45 Quang Trung, Vinh",
    seatCode: "A01",
    fareAmount: 250000,
    paymentCollected: null,
    collectedAmount: null,
    status: "CONFIRMED",
    passengerTripStatus: "WAITING_PICKUP",
    createdAt: "2026-01-10T08:00:00+07:00",
    ...overrides,
  };
}

export function makeOperateData(overrides: Record<string, unknown> = {}) {
  return {
    trip: {
      id: "trip-1",
      tripCode: "VC-1001",
      routeName: "Hà Nội - Vinh",
      departureAt: "2026-01-15T08:00:00+07:00",
      expectedArrivalAt: "2026-01-15T14:00:00+07:00",
      status: "IN_PROGRESS",
    },
    vehicle: {
      id: "vehicle-1",
      plateNumber: "29B-12345",
      vehicleModel: "Ford Transit",
    },
    assignmentStatus: "ARRIVED",
    passengerCount: 2,
    passengers: [makePassenger(), makePassenger({ id: "ticket-2" })],
    ...overrides,
  };
}

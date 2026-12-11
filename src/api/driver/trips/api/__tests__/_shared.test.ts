import { describe, expect, it } from "vitest";

import { makeBackendTrip } from "@/test/fixtures/backend-trip";
import { mapBackendDriverTrip, TRIPS_PATH, tripPath } from "../_shared";

describe("tripPath — dựng đường dẫn endpoint", () => {
  it("không có suffix trả đường dẫn chuyến", () => {
    expect(tripPath("trip-1")).toBe("/me/driver-trips/trip-1");
    expect(TRIPS_PATH).toBe("/me/driver-trips");
  });

  it("có suffix nối thêm một cấp", () => {
    expect(tripPath("trip-1", "accept")).toBe("/me/driver-trips/trip-1/accept");
  });

  it("mã hoá tripId nhưng giữ suffix dạng đường dẫn lồng", () => {
    expect(tripPath("a/b c")).toBe("/me/driver-trips/a%2Fb%20c");
    expect(tripPath("a/b", "passengers/t1/status")).toBe(
      "/me/driver-trips/a%2Fb/passengers/t1/status",
    );
  });

  it("suffix rỗng coi như không có", () => {
    expect(tripPath("trip-1", "")).toBe("/me/driver-trips/trip-1");
  });
});

describe("mapBackendDriverTrip — map phẳng sang lồng trip/vehicle", () => {
  it("map đầy đủ khi có xe", () => {
    const mapped = mapBackendDriverTrip(makeBackendTrip());
    expect(mapped.trip).toMatchObject({
      id: "trip-1",
      tripCode: "VC-1001",
      status: "SCHEDULED",
      routeName: "Hà Nội - Vinh",
      originAreaName: "Hà Nội",
      destinationAreaName: "Vinh",
    });
    expect(mapped.vehicle).toMatchObject({
      id: "vehicle-1",
      plateNumber: "29B-12345",
      vehicleModel: "Ford Transit",
      passengerCapacity: 16,
    });
    expect(mapped.assignmentStatus).toBe("ASSIGNED");
    expect(mapped.passengerCount).toBe(5);
    expect(mapped.expectedRevenue).toBe(1250000);
  });

  it("bỏ vehicle khi vehicleId rỗng/null", () => {
    expect(
      mapBackendDriverTrip(makeBackendTrip({ vehicleId: null, vehiclePlate: null }))
        .vehicle,
    ).toBeUndefined();
    expect(mapBackendDriverTrip(makeBackendTrip({ vehicleId: "" })).vehicle).toBe(
      undefined,
    );
  });

  it("giá trị null/undefined dùng mặc định an toàn", () => {
    const mapped = mapBackendDriverTrip(
      makeBackendTrip({
        actualDepartureAt: null,
        actualArrivalAt: null,
        passengerCount: undefined as unknown as number,
        expectedRevenue: undefined as unknown as number,
      }),
    );
    expect(mapped.trip.actualDepartureAt).toBeUndefined();
    expect(mapped.trip.actualArrivalAt).toBeUndefined();
    expect(mapped.passengerCount).toBe(0);
    expect(mapped.expectedRevenue).toBe(0);
  });

  it("chuyển passengers thô xuống dưới dạng mảng", () => {
    const mapped = mapBackendDriverTrip(
      makeBackendTrip({ passengers: [{ id: "p1" }, { id: "p2" }] }),
    );
    expect(mapped.passengers).toEqual([{ id: "p1" }, { id: "p2" }]);
  });
});

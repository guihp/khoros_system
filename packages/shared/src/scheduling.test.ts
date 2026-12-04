import { describe, expect, it } from "vitest";
import { computeSlots, isAppointmentJoinable, scheduleUpdateSchema, type ScheduleConfig } from "./scheduling.js";

const cfg: ScheduleConfig = {
  duracaoMinutos: 50,
  intervaloMinutos: 10,
  antecedenciaHoras: 2,
  janelas: [{ dia: 1, inicio: "08:00", fim: "11:00" }], // segunda 08–11 BRT
};

describe("computeSlots", () => {
  // Domingo 2026-12-06 12:00 BRT = 15:00 UTC
  const sunday = new Date("2026-12-06T15:00:00Z");

  it("gera horários da janela em BRT convertidos para UTC", () => {
    const slots = computeSlots(cfg, sunday, 2);
    expect(slots.map((s) => s.startsAt)).toEqual([
      "2026-12-07T11:00:00.000Z",
      "2026-12-07T12:00:00.000Z",
      "2026-12-07T13:00:00.000Z",
    ]);
    expect(slots[0]!.endsAt).toBe("2026-12-07T11:50:00.000Z");
  });

  it("não deixa a consulta passar do fim da janela", () => {
    const slots = computeSlots({ ...cfg, janelas: [{ dia: 1, inicio: "08:00", fim: "10:30" }] }, sunday, 2);
    expect(slots).toHaveLength(2);
  });

  it("respeita antecedência mínima", () => {
    // Segunda 08:30 BRT: 08:00 já passou, 09:00 viola 2h, 10:00 ainda viola (09:30+2h=10:30)
    const monday = new Date("2026-12-07T11:30:00Z");
    expect(computeSlots(cfg, monday, 1)).toEqual([]);
    expect(computeSlots({ ...cfg, antecedenciaHoras: 0 }, monday, 1).map((s) => s.startsAt)).toEqual([
      "2026-12-07T12:00:00.000Z",
      "2026-12-07T13:00:00.000Z",
    ]);
  });

  it("remove horários ocupados", () => {
    const slots = computeSlots(cfg, sunday, 2, new Set(["2026-12-07T12:00:00.000Z"]));
    expect(slots.map((s) => s.startsAt)).not.toContain("2026-12-07T12:00:00.000Z");
    expect(slots).toHaveLength(2);
  });

  it("usa a data de Brasília perto da meia-noite UTC", () => {
    // Domingo 23:30 BRT = segunda 02:30 UTC: "hoje" ainda é domingo
    const lateSunday = new Date("2026-12-07T02:30:00Z");
    expect(computeSlots(cfg, lateSunday, 1)).toEqual([]);
    expect(computeSlots(cfg, lateSunday, 2)).toHaveLength(3);
  });
});

describe("scheduleUpdateSchema", () => {
  it("rejeita janela com fim antes do início", () => {
    expect(scheduleUpdateSchema.safeParse({ ...cfg, janelas: [{ dia: 1, inicio: "10:00", fim: "09:00" }] }).success).toBe(false);
  });
});

describe("isAppointmentJoinable", () => {
  const s = "2026-12-07T11:00:00.000Z";
  const e = "2026-12-07T11:50:00.000Z";
  it("abre 10 min antes e fecha no fim", () => {
    expect(isAppointmentJoinable(s, e, new Date("2026-12-07T10:49:00Z"))).toBe(false);
    expect(isAppointmentJoinable(s, e, new Date("2026-12-07T10:50:00Z"))).toBe(true);
    expect(isAppointmentJoinable(s, e, new Date("2026-12-07T11:50:00Z"))).toBe(true);
    expect(isAppointmentJoinable(s, e, new Date("2026-12-07T11:51:00Z"))).toBe(false);
  });
});

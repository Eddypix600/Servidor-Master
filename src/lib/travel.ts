import { fareBetween } from "./economy";

export type Vehicle = "plane" | "train" | "boat";
export type TicketClass = "eco" | "comfort" | "express";
export const VEHICLE_INFO: Record<Vehicle, { icon: string; name: string }> = {
  plane: { icon: "✈️", name: "Avião" }, train: { icon: "🚆", name: "Comboio" }, boat: { icon: "⛴️", name: "Barco" },
};
export const TICKETS: Record<TicketClass, { name: string; icon: string; fare: number; time: number; energy: number; desc: string }> = {
  eco: { name: "Económico", icon: "🪑", fare: 1, time: 1, energy: -6, desc: "Barato, mas cansa." },
  comfort: { name: "Conforto", icon: "🛋️", fare: 1.8, time: 1, energy: 6, desc: "Chegas descansado (+energia)." },
  express: { name: "Expresso", icon: "⚡", fare: 2.6, time: 0.5, energy: -3, desc: "Metade do tempo." },
};
export const TICKET_IDS: TicketClass[] = ["eco", "comfort", "express"];
export const vehicleFor = (a: string, b: string): Vehicle => (a === "porto" || b === "porto" ? "boat" : a === "neon" || b === "neon" ? "plane" : "train");
export const tripCost = (a: string, b: string, cls: TicketClass) => Math.round(fareBetween(a, b) * TICKETS[cls].fare);
export const tripMinutes = (a: string, b: string, cls: TicketClass) => Math.max(30, Math.round((fareBetween(a, b) * 1.1 + 40) * TICKETS[cls].time));
export const formatDuration = (min: number) => `${Math.floor(min / 60)}h${String(min % 60).padStart(2, "0")}`;

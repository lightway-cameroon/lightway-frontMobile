// Données simulées du réseau routier et des lieux, autour du centre de Yaoundé.
// Aucune dépendance : ce fichier ne contient que des valeurs et des fonctions pures.

import { distanceM } from "../../domain/services/geo";
import type { GeoPoint } from "../../domain/entities/geo";
import type { RoadNetwork, RoadEdge } from "../../domain/entities/road-network";
import type { Place } from "../../domain/entities/place";

/** Centre de la grille simulée, et position de repli si le GPS est indisponible. */
export const SIMULATED_CENTER: GeoPoint = { latitude: 3.87, longitude: 11.52 };

const GRID_SIZE = 9;
const STEP_DEG = 0.003; // environ 330 m entre deux carrefours
const MID = Math.floor(GRID_SIZE / 2);

function nodeId(row: number, col: number): string {
  return `n${row}-${col}`;
}

function nodePosition(row: number, col: number): GeoPoint {
  return {
    latitude: SIMULATED_CENTER.latitude + (MID - row) * STEP_DEG,
    longitude: SIMULATED_CENTER.longitude + (col - MID) * STEP_DEG,
  };
}

/** Nom et vitesse d'un tronçon selon sa position dans la grille. */
function roadOf(horizontal: boolean, index: number): { name: string; speedKmh: number } {
  if (horizontal && index === MID) return { name: "Avenue Kennedy", speedKmh: 50 };
  if (!horizontal && index === MID) return { name: "Boulevard du 20 Mai", speedKmh: 50 };
  if (horizontal) return { name: `Rue des Acacias ${index + 1}`, speedKmh: 30 };
  return { name: `Rue des Manguiers ${index + 1}`, speedKmh: 30 };
}

/** Construit le réseau : grille de carrefours reliés horizontalement et verticalement. */
export function buildSimulatedRoadNetwork(): RoadNetwork {
  const nodes: Record<string, GeoPoint> = {};
  const edges: Record<string, RoadEdge[]> = {};

  for (let row = 0; row < GRID_SIZE; row++) {
    for (let col = 0; col < GRID_SIZE; col++) {
      const id = nodeId(row, col);
      nodes[id] = nodePosition(row, col);
      edges[id] = [];
    }
  }

  const link = (fromRow: number, fromCol: number, toRow: number, toCol: number, road: { name: string; speedKmh: number }) => {
    const a = nodeId(fromRow, fromCol);
    const b = nodeId(toRow, toCol);
    const lengthM = distanceM(nodes[a], nodes[b]);
    edges[a].push({ to: b, roadName: road.name, speedKmh: road.speedKmh, lengthM });
    edges[b].push({ to: a, roadName: road.name, speedKmh: road.speedKmh, lengthM });
  };

  for (let row = 0; row < GRID_SIZE; row++) {
    for (let col = 0; col < GRID_SIZE; col++) {
      if (col + 1 < GRID_SIZE) link(row, col, row, col + 1, roadOf(true, row));
      if (row + 1 < GRID_SIZE) link(row, col, row + 1, col, roadOf(false, col));
    }
  }

  return { nodes, edges };
}

/** Lieux simulés de Yaoundé (coordonnées approximatives, à remplacer par les vraies données). */
export const SIMULATED_PLACES: readonly Place[] = [
  { id: "p1", name: "Hôpital Central de Yaoundé", address: "Centre-ville", position: { latitude: 3.8745, longitude: 11.5135 } },
  { id: "p2", name: "Marché Mokolo", address: "Centre-ville", position: { latitude: 3.8805, longitude: 11.518 } },
  { id: "p3", name: "Université de Yaoundé I", address: "Ngoa-Ekélé", position: { latitude: 3.864, longitude: 11.518 } },
  { id: "p4", name: "Carrefour Warda", address: "Centre-ville", position: { latitude: 3.872, longitude: 11.524 } },
  { id: "p5", name: "Hôtel de ville", address: "Centre-ville", position: { latitude: 3.8685, longitude: 11.5215 } },
  { id: "p6", name: "Poste centrale", address: "Centre-ville", position: { latitude: 3.871, longitude: 11.526 } },
  { id: "p7", name: "Marché central", address: "Centre-ville", position: { latitude: 3.876, longitude: 11.52 } },
  { id: "p8", name: "Pharmacie du Centre", address: "Centre-ville", position: { latitude: 3.873, longitude: 11.521 } },
  { id: "p9", name: "Lycée Leclerc", address: "Centre-ville", position: { latitude: 3.866, longitude: 11.514 } },
  { id: "p10", name: "Gare routière Mvan", address: "Mvan", position: { latitude: 3.858, longitude: 11.509 } },
  { id: "p11", name: "Station-service Bastos", address: "Bastos", position: { latitude: 3.879, longitude: 11.529 } },
  { id: "p12", name: "Mvog-Ada", address: "Mvog-Ada", position: { latitude: 3.863, longitude: 11.529 } },
];

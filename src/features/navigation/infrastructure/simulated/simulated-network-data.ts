// Données simulées du réseau routier et des lieux, autour du centre de Yaoundé.
// Aucune dépendance : ce fichier ne contient que des valeurs et des fonctions pures.

import { distanceM } from "../../domain/services/geo";
import type { GeoPoint } from "../../domain/entities/geo";
import type { RoadNetwork, RoadEdge } from "../../domain/entities/road-network";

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


import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

export const SHARED_MATS = {
  darkMetal: new THREE.MeshStandardMaterial({
    color: '#1e2430',
    roughness: 0.35,
    metalness: 0.75,
  }),
  brushedSteel: new THREE.MeshStandardMaterial({
    color: '#94a3b8',
    roughness: 0.28,
    metalness: 0.85,
  }),
  warmWood: new THREE.MeshStandardMaterial({
    color: '#b8875a',
    roughness: 0.58,
    metalness: 0.05,
  }),
  darkWalnut: new THREE.MeshStandardMaterial({
    color: '#5c3c24',
    roughness: 0.5,
    metalness: 0.08,
  }),
  whiteSurface: new THREE.MeshStandardMaterial({
    color: '#e2e8f0',
    roughness: 0.45,
    metalness: 0.05,
  }),
  paper: new THREE.MeshStandardMaterial({
    color: '#f8fafc',
    roughness: 0.85,
    metalness: 0.0,
  }),
  leatherDark: new THREE.MeshStandardMaterial({
    color: '#181c26',
    roughness: 0.48,
    metalness: 0.1,
  }),
  fabricSlate: new THREE.MeshStandardMaterial({
    color: '#334155',
    roughness: 0.85,
    metalness: 0.02,
  }),
  fabricCoral: new THREE.MeshStandardMaterial({
    color: '#E8704A',
    roughness: 0.8,
    metalness: 0.02,
  }),
  plantLeaf: new THREE.MeshStandardMaterial({
    color: '#2e8b57',
    roughness: 0.65,
    metalness: 0.02,
  }),
  potTerracotta: new THREE.MeshStandardMaterial({
    color: '#b55d3d',
    roughness: 0.72,
    metalness: 0.05,
  }),
  glassWall: new THREE.MeshPhysicalMaterial({
    color: '#bfe3ff',
    transparent: true,
    opacity: 0.24,
    roughness: 0.08,
    metalness: 0.05,
    reflectivity: 0.85,
    depthWrite: false,
  }),
  wallLight: new THREE.MeshStandardMaterial({
    color: '#cbd5e1',
    roughness: 0.82,
    metalness: 0.02,
  }),
  baseboard: new THREE.MeshStandardMaterial({
    color: '#1f2633',
    roughness: 0.5,
    metalness: 0.2,
  }),
  coralGlow: new THREE.MeshStandardMaterial({
    color: '#E8704A',
    emissive: '#E8704A',
    emissiveIntensity: 0.9,
    roughness: 0.3,
  }),
};

export const SHARED_GEOS = {
  roundedDeskTop: new RoundedBoxGeometry(1.75, 0.06, 0.82, 3, 0.02),
  roundedChairSeat: new RoundedBoxGeometry(0.46, 0.08, 0.46, 3, 0.03),
  roundedChairBack: new RoundedBoxGeometry(0.44, 0.48, 0.07, 3, 0.025),
  roundedMonitor: new RoundedBoxGeometry(0.58, 0.34, 0.03, 2, 0.01),
  roundedSofaCushion: new RoundedBoxGeometry(0.85, 0.26, 0.78, 3, 0.05),
};

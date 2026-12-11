import type { HeroArtworkId } from "@repo/shared";

export interface HeroArtworkOption {
  id: HeroArtworkId;
  label: string;
  category: string;
  description: string;
}

export const HERO_ARTWORK_OPTIONS: HeroArtworkOption[] = [
  {
    id: "none",
    label: "None",
    category: "Clean",
    description: "Pure avatar header with zero decorative SVG banner",
  },
  {
    id: "kerr-black-hole",
    label: "Kerr Singularity",
    category: "Cosmic",
    description: "Relativistic accretion disk & gravitational lens rings",
  },
  {
    id: "onelink-architecture",
    label: "Edge Router",
    category: "Systems",
    description: "Low-latency hub & edge dispatch topology",
  },
  {
    id: "insidelink-network",
    label: "Neural Mesh",
    category: "Systems",
    description: "Interconnected multi-node signal constellation",
  },
  {
    id: "portfolio-constellation",
    label: "Constellation",
    category: "Editorial",
    description: "Minimal starlight arcs & orbital coordinate markers",
  },
  {
    id: "fluenttube-waveform",
    label: "Audio Waveform",
    category: "Media",
    description: "Harmonic acoustic equalizer & signal envelope",
  },
  {
    id: "abstract-orbital",
    label: "Orbital Rings",
    category: "Minimal",
    description: "Balanced isometric ellipses with accent nucleus",
  },
  {
    id: "abstract-nodes",
    label: "Flow Nodes",
    category: "Minimal",
    description: "Clean bezier signal splines & endpoint badges",
  },
  {
    id: "abstract-grid",
    label: "Perspective Grid",
    category: "Minimal",
    description: "Precision CAD datum grid & horizon scanlines",
  },
];

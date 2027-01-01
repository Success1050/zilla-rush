// Original characters. "rival" is placeholder board data until the online board exists.
export const SKINS = [
  { id: "classic", name: "Classic Zilla", tag: "Small wings, big roar", body: "#35b88a", belly: "#d9f5c9", spike: "#f59e0b", rival: 102 },
  { id: "lava", name: "Lava Zilla", tag: "Too hot to handle", body: "#e2492f", belly: "#ffd08a", spike: "#5b1a12", rival: 64 },
  { id: "frost", name: "Frost Zilla", tag: "Cool under pressure", body: "#4aa8e8", belly: "#e8f8ff", spike: "#ffffff", rival: 41 },
  { id: "robo", name: "Robo Zilla", tag: "Built for the skies", body: "#8a98a8", belly: "#d5dde5", spike: "#22d3ee", rival: 27, extra: "robo" },
  { id: "king", name: "King Zilla", tag: "Bow before takeoff", body: "#8b5cf6", belly: "#eadcff", spike: "#fbbf24", rival: 18, extra: "crown" },
  { id: "shadow", name: "Shadow Zilla", tag: "Blink and you miss him", body: "#343a4f", belly: "#737b96", spike: "#f43f5e", rival: 9, extra: "band" },
];
export const skinById = (id) => SKINS.find((s) => s.id === id) || SKINS[0];

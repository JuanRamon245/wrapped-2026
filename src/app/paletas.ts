/** Rampas de color de menos a más intensidad. La primera es siempre el gris del fondo. */
export const PALETAS: Record<string, string[]> = {
  violeta: ['#1e1e1e', '#5637d6', '#86c6ee', '#5f8a10', '#c4f4e4', '#ffc46e'],
  termica: ['#1e1e1e', '#447a22', '#ee4b4b', '#8d7cff', '#b3f3ff', '#39d0c6'],
  salmon: ['#1e1e1e', '#7a2f38', '#ef4a35', '#27e55c', '#3f87f5', '#b0f2ff'],
  lima: ['#1e1e1e', '#44761f', '#e8505b', '#8f82ff', '#7fe9ee', '#4f8a2a'],
  fuego: ['#1e1e1e', '#12425e', '#2383b8', '#e8491d', '#ff9a2e', '#ffe3a1'],
  ojo: ['#1e1e1e', '#5a0d0d', '#c3150e', '#ff5a1f', '#ffb13b', '#fff0c2'],
  mar: ['#1e1e1e', '#0d4260', '#0f7f9c', '#3fd5e6', '#d6fbff', '#2f6bd8'],
  vidriera: ['#1e1e1e', '#45209a', '#b02fd6', '#ff5fb0', '#ffb27a', '#ffe9c9'],
  hades: ['#1e1e1e', '#1d4442', '#3d7a72', '#9fd6c8', '#e8fff7', '#5b8f84'],
  rayo: ['#1e1e1e', '#6a2b0a', '#c9650f', '#ffb02e', '#fff2a8', '#ff7a2a'],
  tiempo: ['#1e1e1e', '#2d2191', '#4c5df0', '#8fd0ff', '#e6f4ff', '#e0a35a'],
  tridente: ['#1e1e1e', '#0f4b4c', '#14a39c', '#5ff0dc', '#c8463f', '#f1d58a'],
  itaca: ['#1e1e1e', '#5a0c15', '#c3182a', '#ff6a5a', '#ffc59a', '#f7efe6'],
};

export const rgb = (hex: string): [number, number, number] => {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
};

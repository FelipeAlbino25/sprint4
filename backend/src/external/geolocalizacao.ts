export interface Geolocalizacao {
  geocodificar(
    endereco: string,
    cidade?: string,
  ): Promise<{ latitude: number; longitude: number } | null>;
}

const cidadesConhecidas: Record<string, { latitude: number; longitude: number }> = {
  "sao paulo": { latitude: -23.55052, longitude: -46.633308 },
  "rio de janeiro": { latitude: -22.906847, longitude: -43.172896 },
  "belo horizonte": { latitude: -19.916681, longitude: -43.934493 },
  curitiba: { latitude: -25.428356, longitude: -49.273251 },
  "porto alegre": { latitude: -30.034647, longitude: -51.217658 },
  salvador: { latitude: -12.977749, longitude: -38.50163 },
  recife: { latitude: -8.047562, longitude: -34.876964 },
  brasilia: { latitude: -15.793889, longitude: -47.882778 },
  campinas: { latitude: -22.909938, longitude: -47.062633 },
  florianopolis: { latitude: -27.595378, longitude: -48.54805 },
};

export function normalizarTexto(texto: string) {
  return texto
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim()
    .toLowerCase();
}

function hash(texto: string) {
  let valor = 0;
  for (const caractere of texto) {
    valor = (valor * 31 + caractere.charCodeAt(0)) >>> 0;
  }
  return valor;
}

export class GeolocalizacaoMock implements Geolocalizacao {
  async geocodificar(endereco: string, cidade?: string) {
    const chave = (cidade ?? endereco).trim();
    if (!chave) return null;
    const base =
      cidadesConhecidas[normalizarTexto(cidade ?? "")] ?? cidadesConhecidas["sao paulo"];
    const semente = hash(`${normalizarTexto(endereco)}|${normalizarTexto(cidade ?? "")}`);
    const angulo = ((semente % 360) * Math.PI) / 180;
    const raio = 0.01 + ((semente >>> 9) % 40) / 1000;
    return {
      latitude: base.latitude + Math.cos(angulo) * raio,
      longitude: base.longitude + Math.sin(angulo) * raio,
    };
  }
}

export function distanciaKm(
  a: { latitude: number; longitude: number },
  b: { latitude: number; longitude: number },
) {
  const raioTerraKm = 6371;
  const rad = (grau: number) => (grau * Math.PI) / 180;
  const dLat = rad(b.latitude - a.latitude);
  const dLng = rad(b.longitude - a.longitude);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(rad(a.latitude)) * Math.cos(rad(b.latitude)) * Math.sin(dLng / 2) ** 2;
  return 2 * raioTerraKm * Math.asin(Math.sqrt(h));
}

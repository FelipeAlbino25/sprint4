export interface Geolocalizacao { geocodificar(endereco: string): Promise<{ latitude: number; longitude: number } | null>; }
export class GeolocalizacaoMock implements Geolocalizacao {
  async geocodificar(endereco: string) { return endereco.trim() ? { latitude: -23.55052, longitude: -46.633308 } : null; }
}

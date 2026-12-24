export interface Region {
  id: number;
  nombre: string;
}

export interface Provincia {
  id: number;
  nombre: string;
  region: Region;
}

export interface Distrito {
  id: number;
  nombre: string;
  provincia: Provincia;
}

export interface Propietario {
  id: number;
  nombre: string;
  
}

export type TipoAlquiler = 'CUARTO' | 'DEPARTAMENTO' | 'MINIDEPARTAMENTO' | 'CASA';

/** Nombre que ve el usuario para cada tipo. */
export const TIPOS: Record<TipoAlquiler, string> = {
  CUARTO: 'Cuarto',
  DEPARTAMENTO: 'Departamento',
  MINIDEPARTAMENTO: 'Minidepartamento',
  CASA: 'Casa',
};

export interface Habitacion {
  id: number;
  titulo: string;
  descripcion: string;
  precioMensual: number;
  distrito: Distrito;
  propietario: Propietario;
  direccion: string | null;
  telefonoContacto: string;
  cantidadCamas: number | null;
  urlImagen: string | null;
  tipo: TipoAlquiler;
  /** Nombres de los archivos de foto guardados en el backend. */
  fotos: string[];
  publicada: boolean;
  suspendida: boolean;
  fechaCreacion: string;
}

export interface HabitacionRequest {
  titulo: string;
  descripcion: string;
  precioMensual: number;
  distritoId: number;
  direccion: string | null;
  telefonoContacto: string;
  cantidadCamas: number | null;
  urlImagen: string | null;
  tipo: TipoAlquiler;
}

export interface Usuario {
  id: number;
  nombre: string;
  correo: string;
  telefono: string | null;
  fechaRegistro: string;
  rol: 'PROPIETARIO' | 'ADMIN';
  bloqueado: boolean;
}

export interface RegistroRequest {
  nombre: string;
  correo: string;
  clave: string;
  telefono: string | null;
}

export interface ActualizarUsuarioRequest {
  nombre: string;
  correo: string;
  clave: string | null;
  telefono: string | null;
}

export interface TokenResponse {
  accessToken: string;
  refreshToken: string;
  tokenType: string;
  expiresIn: number;
  refreshExpiresIn: number;
}

export interface ApiError {
  fecha: string;
  estado: number;
  mensaje: string;
  detalles: Record<string, string>;
}
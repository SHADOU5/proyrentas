const LADO_MAXIMO = 1600;

/**
 * Reduce la foto antes de subirla: las del celular pesan varios MB y aquí no hace falta tanto detalle.
 * Falla si el archivo no es una imagen que el navegador pueda leer.
 */
export async function reducirFoto(archivo: File): Promise<File> {
  const imagen = await createImageBitmap(archivo);
  const escala = Math.min(1, LADO_MAXIMO / Math.max(imagen.width, imagen.height));
  const lienzo = document.createElement('canvas');
  lienzo.width = Math.round(imagen.width * escala);
  lienzo.height = Math.round(imagen.height * escala);
  const dibujo = lienzo.getContext('2d')!;
  dibujo.fillStyle = '#fff';
  dibujo.fillRect(0, 0, lienzo.width, lienzo.height);
  dibujo.drawImage(imagen, 0, 0, lienzo.width, lienzo.height);
  imagen.close();
  const datos = await new Promise<Blob | null>((listo) => lienzo.toBlob(listo, 'image/jpeg', 0.85));
  if (!datos) throw new Error('No se pudo preparar la foto');
  return new File([datos], 'foto.jpg', { type: 'image/jpeg' });
}
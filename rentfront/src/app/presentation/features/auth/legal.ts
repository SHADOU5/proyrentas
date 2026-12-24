import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-terminos',
  imports: [RouterLink],
  template: `
    <article class="panel">
      <h1>Términos y Condiciones</h1>
      <p>Rentas permite publicar y consultar anuncios de alquiler. Los propietarios deben proporcionar información veraz y mantener sus anuncios actualizados.</p>
      <p>Las personas interesadas contactan al propietario para acordar las condiciones del alquiler. Verifica los datos del anuncio antes de realizar pagos.</p>
      <p>La administración puede suspender anuncios y bloquear cuentas cuando corresponda.</p>
      <a routerLink="/registro">Volver al registro</a>
    </article>
  `,
})
export class Terminos {}

@Component({
  selector: 'app-privacidad',
  imports: [RouterLink],
  template: `
    <article class="panel">
      <h1>Política de Privacidad</h1>
      <p>Rentas utiliza el nombre, correo y teléfono proporcionados para gestionar la cuenta y los anuncios. El teléfono de contacto del anuncio puede mostrarse a visitantes.</p>
      <p>La sesión utiliza tokens almacenados en el navegador. Puedes actualizar tus datos desde tu perfil y cerrar la sesión desde el menú.</p>
      <a routerLink="/registro">Volver al registro</a>
    </article>
  `,
})
export class Privacidad {}

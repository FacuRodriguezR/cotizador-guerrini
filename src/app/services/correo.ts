import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { Client } from '../interface/auth';
import { OrderResponse } from '../interface/pedidos';
import { api } from './api-utils';

/** Body que se manda al backend para enviar el detalle del pedido */
export interface EnviarPedidoRequest {
    correo: string;
    asunto: string;
    html: string;
}

const formatoPrecio = new Intl.NumberFormat('es-AR', { style: 'currency', currency: 'ARS', maximumFractionDigits: 0 });
const formatoFecha = new Intl.DateTimeFormat('es-AR', { dateStyle: 'long', timeStyle: 'short' });

/** Escapa texto para meterlo en el HTML del correo */
function esc(texto: string | number | null | undefined): string {
    return String(texto ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
}

/**
 * Plantilla HTML del correo con el detalle del pedido.
 * Usa tablas y estilos en línea porque es lo que soportan los clientes de correo.
 */
export function plantillaPedido(pedido: OrderResponse, cliente: Client | null): string {
    const filas = pedido.items
        .map(
            (i) => `
        <tr>
          <td style="padding:10px 12px;border-bottom:1px solid #e2e8f0;font-family:monospace;color:#475569;">${esc(i.articulo)}</td>
          <td style="padding:10px 12px;border-bottom:1px solid #e2e8f0;color:#0f172a;">${esc(i.descripcion ?? 'Artículo ' + i.articulo)}</td>
          <td style="padding:10px 12px;border-bottom:1px solid #e2e8f0;text-align:center;color:#0f172a;">${esc(i.cantidad)}</td>
          <td style="padding:10px 12px;border-bottom:1px solid #e2e8f0;text-align:right;color:#475569;">${esc(formatoPrecio.format(i.unitario))}</td>
          <td style="padding:10px 12px;border-bottom:1px solid #e2e8f0;text-align:right;font-weight:bold;color:#0f172a;">${esc(formatoPrecio.format(i.subtotal))}</td>
        </tr>`,
        )
        .join('');

    return `<!DOCTYPE html>
<html lang="es">
<body style="margin:0;padding:0;background:#f1f5f9;font-family:Arial,Helvetica,sans-serif;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f1f5f9;padding:24px 0;">
    <tr>
      <td align="center">
        <table role="presentation" width="640" cellpadding="0" cellspacing="0" style="max-width:640px;width:100%;background:#ffffff;border-radius:12px;overflow:hidden;border:1px solid #e2e8f0;">
          <tr><td style="height:4px;background:#dc2626;"></td></tr>
          <tr>
            <td style="padding:24px 28px 8px;">
              <p style="margin:0;font-size:11px;letter-spacing:3px;text-transform:uppercase;color:#dc2626;font-weight:bold;">Guerrini Neumáticos</p>
              <h1 style="margin:8px 0 4px;font-size:22px;color:#0f172a;">Pedido N° ${esc(pedido.nroPedido)}</h1>
              <p style="margin:0;font-size:13px;color:#64748b;">${esc(formatoFecha.format(new Date(pedido.fecha)))}</p>
            </td>
          </tr>
          <tr>
            <td style="padding:12px 28px;">
              <p style="margin:0;font-size:14px;color:#334155;">
                ${cliente?.nombre ? `Hola <strong>${esc(cliente.nombre)}</strong>, ` : ''}este es el detalle de tu pedido
                (cuenta N° ${esc(pedido.nroCuenta)}).
              </p>
            </td>
          </tr>
          <tr>
            <td style="padding:8px 28px 0;">
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;font-size:13px;">
                <thead>
                  <tr style="background:#f8fafc;">
                    <th align="left" style="padding:10px 12px;font-size:11px;text-transform:uppercase;letter-spacing:1px;color:#64748b;border-bottom:2px solid #cbd5e1;">Código</th>
                    <th align="left" style="padding:10px 12px;font-size:11px;text-transform:uppercase;letter-spacing:1px;color:#64748b;border-bottom:2px solid #cbd5e1;">Descripción</th>
                    <th style="padding:10px 12px;font-size:11px;text-transform:uppercase;letter-spacing:1px;color:#64748b;border-bottom:2px solid #cbd5e1;">Cant.</th>
                    <th align="right" style="padding:10px 12px;font-size:11px;text-transform:uppercase;letter-spacing:1px;color:#64748b;border-bottom:2px solid #cbd5e1;">P. unitario</th>
                    <th align="right" style="padding:10px 12px;font-size:11px;text-transform:uppercase;letter-spacing:1px;color:#64748b;border-bottom:2px solid #cbd5e1;">Importe</th>
                  </tr>
                </thead>
                <tbody>${filas}</tbody>
              </table>
            </td>
          </tr>
          <tr>
            <td style="padding:20px 28px;">
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#ecfdf5;border:1px solid #a7f3d0;border-radius:10px;">
                <tr>
                  <td style="padding:14px 18px;font-size:12px;font-weight:bold;letter-spacing:2px;text-transform:uppercase;color:#047857;">Total</td>
                  <td align="right" style="padding:14px 18px;font-size:22px;font-weight:bold;color:#0f172a;">${esc(formatoPrecio.format(pedido.total))}</td>
                </tr>
              </table>
            </td>
          </tr>
          <tr>
            <td style="padding:0 28px 24px;font-size:12px;color:#94a3b8;">
              Precios sugeridos al momento del pedido. Ante cualquier consulta, comunicate con tu vendedor.
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

@Injectable({ providedIn: 'root' })
export class CorreoService {
    private readonly http = inject(HttpClient);

    /**
     * Envía el detalle del pedido por correo.
     * ⚠️ POST /api/orders/:nroPedido/email NO está en la documentación actual:
     * lo tiene que crear el backend (el front no puede mandar mails por sí solo).
     */
    enviarPedido(correo: string, pedido: OrderResponse, cliente: Client | null): Observable<void> {
        const body: EnviarPedidoRequest = {
            correo: correo.trim(),
            asunto: `Guerrini Neumáticos — Pedido N° ${pedido.nroPedido}`,
            html: plantillaPedido(pedido, cliente),
        };
        return this.http.post<void>(api(`/orders/${pedido.nroPedido}/email`), body);
    }
}
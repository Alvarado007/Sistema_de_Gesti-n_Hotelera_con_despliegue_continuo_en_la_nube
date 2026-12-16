import PDFDocument from 'pdfkit';
import { formatIsoDate } from '../common/date.utils';

export interface InvoicePdfData {
  code: string;
  status: string;
  createdAt: Date;
  checkedInAt: Date | null;
  checkedOutAt: Date | null;
  checkInDate: Date;
  checkOutDate: Date;
  nights: number;
  guestsCount: number;
  baseAmount: number;
  highSeasonSurcharge: number;
  minibarTotal: number;
  cancellationFee: number;
  totalAmount: number;
  guest: {
    fullName: string;
    email: string;
    phone: string | null;
    documentId: string | null;
  };
  room: {
    number: string;
    floor: number;
    roomTypeName: string;
    nightlyRate: number;
  };
  consumptions: Array<{
    itemName: string;
    quantity: number;
    unitPrice: number;
    totalPrice: number;
    consumedAt: Date;
  }>;
}

function formatCop(amount: number): string {
  return `$${amount.toLocaleString('es-CO', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  })} COP`;
}

/**
 * Generates an itemized Hotel Bahía folio PDF buffer in memory.
 */
export function generateInvoicePdfBuffer(
  data: InvoicePdfData,
): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ size: 'A4', margin: 48 });
    const chunks: Buffer[] = [];

    doc.on('data', (chunk: Buffer) => chunks.push(chunk));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);

    // Header
    doc
      .fillColor('#1e4aa0')
      .fontSize(22)
      .text('HOTEL BAHÍA', { align: 'left' });
    doc
      .fillColor('#4a5672')
      .fontSize(10)
      .text('Cuenta Detallada de Estadía — Documento de Recepción');
    doc.moveDown(0.8);

    doc
      .strokeColor('#d8c7a6')
      .lineWidth(1)
      .moveTo(48, doc.y)
      .lineTo(547, doc.y)
      .stroke();
    doc.moveDown(0.8);

    // Reservation & Guest info
    doc
      .fillColor('#13213d')
      .fontSize(11)
      .text(`Código de Reserva: ${data.code}`)
      .text(`Estado: ${data.status}`)
      .text(
        `Habitación: #${data.room.number} (Piso ${data.room.floor}) — ${data.room.roomTypeName}`,
      )
      .text(
        `Estadía: ${formatIsoDate(data.checkInDate)} al ${formatIsoDate(data.checkOutDate)} (${data.nights} noches, ${data.guestsCount} huéspedes)`,
      );

    if (data.checkedInAt) {
      doc.text(`Check-in registrado: ${data.checkedInAt.toISOString()}`);
    }
    if (data.checkedOutAt) {
      doc.text(`Check-out registrado: ${data.checkedOutAt.toISOString()}`);
    }

    doc.moveDown(0.6);
    doc.fillColor('#1e4aa0').fontSize(12).text('Datos del Huésped');
    doc
      .fillColor('#13213d')
      .fontSize(10.5)
      .text(`Nombre: ${data.guest.fullName}`)
      .text(`Correo: ${data.guest.email}`)
      .text(`Teléfono: ${data.guest.phone ?? 'No registrado'}`)
      .text(`Documento: ${data.guest.documentId ?? 'No registrado'}`);

    doc.moveDown(1);

    // Lodging charges
    doc
      .fillColor('#1e4aa0')
      .fontSize(12)
      .text('Detalle de Cargos de Hospedaje');
    doc.moveDown(0.3);

    doc
      .fillColor('#13213d')
      .fontSize(10.5)
      .text(
        `Alojamiento (${data.nights} noches x ${formatCop(data.room.nightlyRate)}): ${formatCop(data.baseAmount)}`,
      );
    if (data.highSeasonSurcharge > 0) {
      doc.text(
        `Recargo de temporada alta: ${formatCop(data.highSeasonSurcharge)}`,
      );
    }
    if (data.cancellationFee > 0) {
      doc.text(
        `Cargo por cancelación tardía (< 48h): ${formatCop(data.cancellationFee)}`,
      );
    }

    doc.moveDown(0.8);

    // Minibar consumptions
    doc.fillColor('#1e4aa0').fontSize(12).text('Consumos de Minibar');
    doc.moveDown(0.3);

    if (data.consumptions.length === 0) {
      doc
        .fillColor('#4a5672')
        .fontSize(10)
        .text('Sin consumos de minibar registrados.');
    } else {
      for (const item of data.consumptions) {
        doc
          .fillColor('#13213d')
          .fontSize(10)
          .text(
            `• ${item.itemName} (${item.quantity} x ${formatCop(item.unitPrice)}) — ${formatCop(item.totalPrice)}`,
          );
      }
      doc.moveDown(0.3);
      doc
        .fillColor('#13213d')
        .fontSize(10.5)
        .text(`Subtotal minibar: ${formatCop(data.minibarTotal)}`);
    }

    doc.moveDown(1);
    doc
      .strokeColor('#1e4aa0')
      .lineWidth(1.2)
      .moveTo(48, doc.y)
      .lineTo(547, doc.y)
      .stroke();
    doc.moveDown(0.6);

    doc
      .fillColor('#13213d')
      .fontSize(14)
      .text(`TOTAL GENERAL: ${formatCop(data.totalAmount)}`, {
        align: 'right',
      });

    doc.moveDown(1.5);
    doc
      .fillColor('#4a5672')
      .fontSize(9)
      .text('Gracias por hospedarse en Hotel Bahía.', { align: 'center' });

    doc.end();
  });
}

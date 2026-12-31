import "server-only";

import QRCode from "qrcode";

export function getTableCustomerUrl(tableNumber: number, requestUrl: string) {
  if (!Number.isSafeInteger(tableNumber) || tableNumber < 1) {
    throw new Error("A valid table number is required to generate a QR code.");
  }

  const configuredAppUrl = process.env.NEXT_PUBLIC_APP_URL?.trim();
  const baseUrl = new URL(configuredAppUrl || requestUrl);
  if (baseUrl.protocol !== "https:" && baseUrl.protocol !== "http:") {
    throw new Error("The customer URL must use HTTP or HTTPS.");
  }

  return new URL(`/menu/${tableNumber}`, baseUrl.origin).toString();
}

export function createTableQrPng(tableNumber: number, requestUrl: string) {
  const customerUrl = getTableCustomerUrl(tableNumber, requestUrl);
  return QRCode.toBuffer(customerUrl, {
    errorCorrectionLevel: "H",
    margin: 2,
    type: "png",
    width: 480,
  });
}

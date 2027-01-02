const wholePesos = pesoFormat(0);
const withCentavos = pesoFormat(2);

export function peso(centavos: number): string {
  const format = centavos % 100 === 0 ? wholePesos : withCentavos;
  return format.format(centavos / 100);
}

export function withServiceFee(rentCentavos: number, basisPoints: number) {
  return (
    rentCentavos + Math.floor((rentCentavos * basisPoints + 5_000) / 10_000)
  );
}

function pesoFormat(decimals: number) {
  return new Intl.NumberFormat("en-PH", {
    style: "currency",
    currency: "PHP",
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
}

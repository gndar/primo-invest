export const centimes = (euros: number) => Math.sign(euros) * Math.floor((Math.round(Math.abs(euros) * 1e6) + 5000) / 10000);

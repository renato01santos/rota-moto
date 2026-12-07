export const operationalErrors: Record<string,string> = {
  dados: "Confira os valores, datas e campos obrigatórios.",
  arquivo: "Use um PDF válido de até 4 MB para o comprovante.",
  saldo: "O valor informado supera o saldo da parcela.",
  caucao: "Confira se a caução já foi recebida ou se o saldo cobre a devolução.",
  operacao: "Não foi possível salvar a operação. Confira os dados e tente novamente.",
};

export const paymentLabels = {
  pix: "Pix", cash: "Dinheiro", card: "Cartão", transfer: "Transferência", other: "Outro",
};
export const expenseLabels: Record<string,string> = {
  maintenance: "Manutenção", insurance: "Seguro", tax: "Documentação e tributos", fuel: "Combustível", other: "Outras",
};
export const installmentLabels: Record<string,string> = {
  pending:"Pendente", paid:"Paga", partial:"Parcial", overdue:"Atrasada", canceled:"Cancelada",
};
export const scopes = { all:"Todos os registros", real:"Operação real", simulation:"Simulações" } as const;

export function operationToday() {
  return new Intl.DateTimeFormat("en-CA",{ timeZone:"America/Belem",year:"numeric",month:"2-digit",day:"2-digit" }).format(new Date());
}

export function validPeriod(from?: string, until?: string) {
  const today = operationToday();
  const safe = (day?: string) => {
    if (!day || !/^\d{4}-\d{2}-\d{2}$/.test(day)) return false;
    const t = new Date(day);
    return Number.isFinite(t.getTime()) && t.toISOString().slice(0,10) === day;
  };
  if (from && until && safe(from) && safe(until)) {
    const difference = Date.parse(until) - Date.parse(from);
    if (difference >= 0 && difference <= 366 * 86_400_000 && from >= "1900-01-01" && until <= "2200-12-31") return { from, until };
  }
  return { from: today.slice(0,7)+"-01", until: today };
}

export function operationScope(value?: string): keyof typeof scopes {
  return value === "real" || value === "simulation" ? value : "all";
}

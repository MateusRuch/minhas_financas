export interface ConfigAuth {
  usuario: string;
  senhaHash: string;
  jwtSecret: string;
  /** Validade do Token_JWT (formato aceito por jsonwebtoken). */
  expiracao: string;
}

/**
 * Lê o usuário único fixo (PEND-4) das variáveis de ambiente.
 * Falha cedo se algo obrigatório estiver ausente.
 */
export function carregarConfigAuth(env: NodeJS.ProcessEnv = process.env): ConfigAuth {
  const usuario = env['AUTH_USUARIO'];
  const senhaHash = env['AUTH_SENHA_HASH'];
  const jwtSecret = env['JWT_SECRET'];

  const ausentes = [
    ['AUTH_USUARIO', usuario],
    ['AUTH_SENHA_HASH', senhaHash],
    ['JWT_SECRET', jwtSecret],
  ]
    .filter(([, valor]) => !valor)
    .map(([nome]) => nome);

  if (ausentes.length > 0) {
    throw new Error(`Variáveis de ambiente ausentes: ${ausentes.join(', ')}`);
  }

  return {
    usuario: usuario as string,
    senhaHash: senhaHash as string,
    jwtSecret: jwtSecret as string,
    expiracao: env['JWT_EXPIRACAO'] || '8h',
  };
}

import 'dotenv/config';
import { criarApp } from './app';
import { carregarConfigAuth } from './auth';
import { RepositorioJson } from './repositorio/repositorio-json';

const porta = Number(process.env['PORT'] ?? 3000);

const app = criarApp({
  repositorio: new RepositorioJson(),
  configAuth: carregarConfigAuth(),
});

app.listen(porta, () => {
  console.log(`API Minhas Finanças ouvindo na porta ${porta}`);
});

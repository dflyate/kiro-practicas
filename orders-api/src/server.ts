import { createApp } from './app.js';
import { config } from './config.js';
import { InMemoryOrderRepository } from './repositories/in-memory-order-repository.js';

const repository = InMemoryOrderRepository.fromSeedFile(config.seedFile);
const app = createApp({ repository });

app.listen(config.port, () => {
  console.info(`colibri-orders-api escuchando en http://localhost:${config.port}`);
  console.info(`Pedidos cargados: ${repository.findAll().length}`);
});

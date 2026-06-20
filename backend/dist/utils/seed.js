"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const db_1 = require("../config/db");
async function main() {
    console.log('Clearing database...');
    await db_1.prisma.task.deleteMany();
    await db_1.prisma.resource.deleteMany();
    await db_1.prisma.optimizationRun.deleteMany();
    console.log('Seeding resources...');
    const resources = [
        { name: 'Worker-Node-Alpha', type: 'CPU_NODE', status: 'AVAILABLE', capacity: 100.0, utilization: 0.0 },
        { name: 'Worker-Node-Beta', type: 'CPU_NODE', status: 'AVAILABLE', capacity: 100.0, utilization: 0.0 },
        { name: 'Compute-Grid-1', type: 'GPU_NODE', status: 'AVAILABLE', capacity: 200.0, utilization: 0.0 },
        { name: 'Compute-Grid-2', type: 'GPU_NODE', status: 'AVAILABLE', capacity: 250.0, utilization: 0.0 },
        { name: 'Edge-Collector-X', type: 'CPU_NODE', status: 'AVAILABLE', capacity: 50.0, utilization: 0.0 },
        { name: 'Memory-Vault-Omega', type: 'MEMORY_NODE', status: 'AVAILABLE', capacity: 500.0, utilization: 0.0 }
    ];
    for (const r of resources) {
        const created = await db_1.prisma.resource.create({ data: r });
        console.log(`Created Resource: ${created.name} (${created.type}) - Capacity: ${created.capacity}`);
    }
    console.log('Database seeding completed successfully!');
}
main()
    .catch((e) => {
    console.error(e);
    process.exit(1);
})
    .finally(async () => {
    await db_1.prisma.$disconnect();
});

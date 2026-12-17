import { AppModule } from './app.module';
import { DashboardModule } from './modules/dashboard/dashboard.module';

describe('AppModule', () => {
  it('registers DashboardModule so /api/dashboard/* routes exist', () => {
    const imports = Reflect.getMetadata('imports', AppModule) as unknown[];
    expect(imports).toContain(DashboardModule);
  });
});

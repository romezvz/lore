import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { App } from './app';
import { routes } from './app.routes';

describe('App', () => {
  it('renders the shell with a skip link and the router outlet', async () => {
    TestBed.configureTestingModule({ providers: [provideRouter(routes)] });
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    const root: HTMLElement = fixture.nativeElement;
    expect(root.querySelector('button')?.textContent).toContain('Saltar al contenido');
    expect(root.querySelector('router-outlet')).not.toBeNull();
  });

  it('keeps unknown URLs and shows the 404 page with a way home', async () => {
    TestBed.configureTestingModule({ providers: [provideRouter(routes)] });
    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl('/missing');
    const root: HTMLElement = harness.routeNativeElement!;
    expect(TestBed.inject(Router).url).toBe('/missing');
    expect(root.querySelector('h1')?.textContent?.trim()).toBe('Página no encontrada');
    expect(root.querySelector('a.btn-primary')?.getAttribute('href')).toBe('/home');
  });
});

// @vitest-environment jsdom
import { afterEach, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
const scan = vi.hoisted(() => ({ result: null as unknown }));
vi.mock('../src/core/photoImport', () => ({
  photoImportAvailable: () => true,
  scanPhoto: async () => scan.result,
}));
import { ProgramEditor } from '../src/components/ProgramEditor';
import { parsePlan } from '../src/core/scan';
import { fixture } from './fixtures';
import type { Exercise, Program } from '../src/core/model';
afterEach(cleanup);
// jsdom has no modal dialogs.
HTMLDialogElement.prototype.showModal = function () {
  this.open = true;
};
HTMLDialogElement.prototype.close = function () {
  this.open = false;
};

const photo = () => new File(['x'], 'scheda.jpg', { type: 'image/jpeg' });
const rows = (t: string) => t.split('\n').map((text) => ({ text, confidence: 0.9 }));

it('importa la foto nell’editor, chiede se sostituire e salva solo su conferma', async () => {
  scan.result = parsePlan(rows('Giorno 1\nPanca piana 4x8 rec 90"\nCrunch 3 x max'));
  const d = fixture();
  let saved: { p: Program; e: Exercise[] } | null = null;
  const onSave = vi.fn(async (p: Program, e: Exercise[]) => {
    saved = { p, e };
    return true;
  });
  render(<ProgramEditor data={d} busy={false} onDirty={() => {}} onSave={onSave} />);
  fireEvent.change(screen.getByLabelText('Foto della scheda'), { target: { files: [photo()] } });
  await screen.findByRole('dialog');
  expect(onSave).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole('button', { name: 'Sostituisci' }));
  expect(screen.getByRole('status').textContent).toContain('Ho letto 2 esercizi in 1 giornata');
  expect(screen.getAllByText('Da verificare')).toHaveLength(1);
  expect(screen.getByLabelText('Nome giornata 1')).toHaveProperty('value', 'Giorno 1');
  fireEvent.click(screen.getByRole('button', { name: 'Salva scheda' }));
  await waitFor(() => expect(saved).not.toBeNull());
  expect(saved!.p.days.map((x) => x.prescriptions.length)).toEqual([2]);
  expect(screen.queryByText('Da verificare')).toBeNull();
});

it('spiega quando la foto non contiene esercizi', async () => {
  scan.result = parsePlan(rows('Palestra Fitness Club'));
  render(<ProgramEditor data={fixture()} busy={false} onDirty={() => {}} onSave={vi.fn()} />);
  fireEvent.change(screen.getByLabelText('Foto della scheda'), { target: { files: [photo()] } });
  expect((await screen.findByRole('alert')).textContent).toContain('Non ho trovato esercizi');
});

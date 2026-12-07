// @vitest-environment jsdom
import { afterEach, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor, act } from '@testing-library/react';
import { ProgramEditor } from '../src/components/ProgramEditor';
import { fixture } from './fixtures';
import { makeBackup, parseBackup } from '../src/core/backup';
import type { Exercise, Program } from '../src/core/model';
afterEach(cleanup);
it('un esercizio vuoto creato e rimosso non rende il backup inutilizzabile', async () => {
  const d = fixture();
  let captured: Exercise[] = [];
  render(
    <ProgramEditor
      data={d}
      busy={false}
      onDirty={() => {}}
      onSave={async (p, e) => {
        d.program = p;
        d.exercises = e;
        captured = e;
        return true;
      }}
    />,
  );
  fireEvent.click(screen.getByRole('button', { name: 'Nuovo esercizio' }));
  fireEvent.click(screen.getByRole('button', { name: 'Rimuovi esercizio', exact: true }));
  fireEvent.click(screen.getByRole('button', { name: 'Salva scheda' }));
  await waitFor(() => expect(captured).toHaveLength(1));
  expect(parseBackup(JSON.stringify(makeBackup(d))).data.exercises).toHaveLength(1);
});
it('una modifica durante il salvataggio rimane sporca e non è dichiarata salvata', async () => {
  let resolve: (v: boolean) => void = () => {};
  const onDirty = vi.fn();
  const save = vi.fn(
    (_p: Program, _e: Exercise[]) =>
      new Promise<boolean>((r) => {
        resolve = r;
      }),
  );
  render(<ProgramEditor data={fixture()} busy={false} onDirty={onDirty} onSave={save} />);
  fireEvent.change(screen.getByLabelText('Nome della scheda'), {
    target: { value: 'Prima modifica' },
  });
  fireEvent.click(screen.getByRole('button', { name: 'Salva scheda' }));
  fireEvent.change(screen.getByLabelText('Nome della scheda'), {
    target: { value: 'Modifica successiva' },
  });
  await act(async () => resolve(true));
  expect(onDirty.mock.calls.at(-1)).toEqual([true]);
  expect(screen.queryByText('Scheda salvata.')).toBeNull();
});
it('riutilizza identità e riordina giornate ed esercizi senza alterare lo storico', async () => {
  const d = fixture();
  let saved: Program | null = null;
  render(
    <ProgramEditor
      data={d}
      busy={false}
      onDirty={() => {}}
      onSave={async (p) => {
        saved = p;
        return true;
      }}
    />,
  );
  fireEvent.click(screen.getByRole('button', { name: 'Aggiungi giornata' }));
  fireEvent.change(screen.getAllByLabelText('Riutilizza un esercizio')[1], {
    target: { value: 'ex' },
  });
  fireEvent.click(screen.getByRole('button', { name: 'Sposta su Giornata 2', exact: true }));
  fireEvent.click(screen.getByRole('button', { name: 'Salva scheda' }));
  await waitFor(() => expect(saved?.days[0].name).toBe('Giornata 2'));
  expect(saved!.days[0].prescriptions[0].exerciseId).toBe('ex');
  expect(saved!.days[1].prescriptions[0].exerciseId).toBe('ex');
});

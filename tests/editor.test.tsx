// @vitest-environment jsdom
import { afterEach, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor, act } from '@testing-library/react';
import { ProgramEditor } from '../src/components/ProgramEditor';
import { fixture } from './fixtures';
import { makeBackup, parseBackup } from '../src/core/backup';
import { startSession } from '../src/core/logic';
import type { Exercise, Program } from '../src/core/model';
afterEach(cleanup);
// jsdom has no modal dialogs.
HTMLDialogElement.prototype.showModal = function () {
  this.open = true;
};
HTMLDialogElement.prototype.close = function () {
  this.open = false;
};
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
  fireEvent.change(screen.getByLabelText('Nome della scheda'), { target: { value: 'Nuovo nome' } });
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
it('mostra Salva scheda solo quando la scheda è cambiata', async () => {
  const onDirty = vi.fn();
  render(
    <ProgramEditor data={fixture()} busy={false} onDirty={onDirty} onSave={async () => true} />,
  );
  const name = screen.getByLabelText('Nome della scheda') as HTMLInputElement;
  const original = name.value;
  expect(screen.queryByRole('button', { name: 'Salva scheda' })).toBeNull();
  expect(screen.queryByText('Salva per applicare le modifiche.')).toBeNull();
  fireEvent.change(name, { target: { value: 'Altro nome' } });
  expect(screen.getByText('Salva per applicare le modifiche.')).toBeTruthy();
  expect(onDirty.mock.calls.at(-1)).toEqual([true]);
  // tornare al valore salvato non è una modifica
  fireEvent.change(name, { target: { value: original } });
  expect(screen.queryByRole('button', { name: 'Salva scheda' })).toBeNull();
  expect(onDirty.mock.calls.at(-1)).toEqual([false]);
  // dopo il salvataggio la barra sparisce e resta la conferma
  fireEvent.change(name, { target: { value: 'Altro nome' } });
  fireEvent.click(screen.getByRole('button', { name: 'Salva scheda' }));
  await waitFor(() => expect(screen.getByText('Scheda salvata.')).toBeTruthy());
  expect(screen.queryByRole('button', { name: 'Salva scheda' })).toBeNull();
  expect(onDirty.mock.calls.at(-1)).toEqual([false]);
});
it('i nomi sono suggerimenti: selezionando il campo si svuota, lasciandolo vuoto torna il nome', () => {
  const onDirty = vi.fn();
  render(
    <ProgramEditor data={fixture()} busy={false} onDirty={onDirty} onSave={async () => true} />,
  );
  const name = screen.getByLabelText('Nome della scheda') as HTMLInputElement;
  const original = name.value;
  expect(original).not.toBe('');
  fireEvent.focus(name);
  expect(name.value).toBe('');
  // solo selezionare non è una modifica
  expect(screen.queryByRole('button', { name: 'Salva scheda' })).toBeNull();
  fireEvent.blur(name);
  expect(name.value).toBe(original);
  // scritto e poi cancellato: torna il nome di prima
  fireEvent.focus(name);
  fireEvent.change(name, { target: { value: 'P' } });
  fireEvent.change(name, { target: { value: '' } });
  fireEvent.blur(name);
  expect(name.value).toBe(original);
  // scritto: resta il testo dell'utente
  fireEvent.focus(name);
  fireEvent.change(name, { target: { value: 'Ipertrofia' } });
  fireEvent.blur(name);
  expect(name.value).toBe('Ipertrofia');
  expect(onDirty.mock.calls.at(-1)).toEqual([true]);
  const day = screen.getByLabelText('Nome giornata 1') as HTMLInputElement;
  fireEvent.focus(day);
  expect(day.value).toBe('');
});
it('elimina scheda chiede conferma prima di eliminare', async () => {
  const onDelete = vi.fn(async () => true);
  render(
    <ProgramEditor
      data={fixture()}
      busy={false}
      onDirty={() => {}}
      onSave={async () => true}
      onDelete={onDelete}
    />,
  );
  fireEvent.click(screen.getByRole('button', { name: 'Elimina scheda' }));
  expect(onDelete).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole('button', { name: 'Annulla' }));
  expect(screen.queryByRole('button', { name: 'Elimina definitivamente' })).toBeNull();
  fireEvent.click(screen.getByRole('button', { name: 'Elimina scheda' }));
  fireEvent.click(screen.getByRole('button', { name: 'Elimina definitivamente' }));
  await waitFor(() => expect(onDelete).toHaveBeenCalledTimes(1));
});
it('durante un allenamento in corso la scheda non si elimina', () => {
  const d = fixture();
  startSession(d, 'day');
  const onDelete = vi.fn(async () => true);
  render(
    <ProgramEditor
      data={d}
      busy={false}
      onDirty={() => {}}
      onSave={async () => true}
      onDelete={onDelete}
    />,
  );
  fireEvent.click(screen.getByRole('button', { name: 'Elimina scheda' }));
  expect(screen.getByText(/allenamento in corso/)).toBeTruthy();
  expect(screen.queryByRole('button', { name: 'Elimina definitivamente' })).toBeNull();
});

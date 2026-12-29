import * as React from 'react';
import { WebPartContext } from '@microsoft/sp-webpart-base';
import { ILibraryField } from '../../models/ILibraryField';
import { IProcedureDocument } from '../../models/IProcedureDocument';
import { IProcedureDocumentsSettings } from '../../models/IProcedureDocumentsSettings';
import { IProcedureLibraryData, loadProcedureLibraryData } from '../../services/ProcedureDocumentService';
import { collectRequiredFieldNames } from '../../utilities/settingsResolver';
import { getDescriptionFieldInternalName } from '../../utilities/viewModelResolver';

export type LibraryLoadStatus = 'notConfigured' | 'loading' | 'ready' | 'error';

/** State returned by useProcedureLibraryData. */
export interface IProcedureLibraryDataState {
  loadStatus: LibraryLoadStatus;
  libraryFields: ILibraryField[];
  documents: IProcedureDocument[];
}

const EMPTY_DATA_STATE: IProcedureLibraryDataState = { loadStatus: 'loading', libraryFields: [], documents: [] };

/** Converts loaded library data into the "ready" state. */
function toReadyState(libraryData: IProcedureLibraryData): IProcedureLibraryDataState {
  return { loadStatus: 'ready', libraryFields: libraryData.fields, documents: libraryData.documents };
}

/**
 * Loads the configured library's documents and reloads whenever the library or
 * any configured column changes. Background cache refreshes update the state in place.
 */
export function useProcedureLibraryData(
  context: WebPartContext,
  settings: IProcedureDocumentsSettings,
  displayColumnFieldNames: string[]
): IProcedureLibraryDataState {
  const [dataState, setDataState] = React.useState<IProcedureLibraryDataState>(EMPTY_DATA_STATE);
  const requiredFieldNames = collectRequiredFieldNames(settings, displayColumnFieldNames);
  const descriptionFieldInternalName = getDescriptionFieldInternalName(settings);
  const requestSignature = [settings.libraryId, requiredFieldNames.join(','), settings.titleFieldInternalName,
    descriptionFieldInternalName, settings.cacheDurationMinutes].join('|');

  React.useEffect(() => {
    if (!settings.libraryId) {
      setDataState({ ...EMPTY_DATA_STATE, loadStatus: 'notConfigured' });
      return undefined;
    }

    let isCurrentRequest = true;
    setDataState(EMPTY_DATA_STATE);
    const applyIfCurrent = (libraryData: IProcedureLibraryData): void => {
      if (isCurrentRequest) setDataState(toReadyState(libraryData));
    };

    loadProcedureLibraryData({
      context,
      libraryId: settings.libraryId,
      requiredFieldNames,
      titleFieldInternalName: settings.titleFieldInternalName,
      descriptionFieldInternalName,
      cacheDurationMinutes: settings.cacheDurationMinutes
    }, applyIfCurrent)
      .then(applyIfCurrent)
      .catch(error => {
        console.error('[ProcedureDocuments] Failed to load the library:', error);
        if (isCurrentRequest) setDataState({ ...EMPTY_DATA_STATE, loadStatus: 'error' });
      });

    return () => { isCurrentRequest = false; };
  }, [context, requestSignature]);

  return dataState;
}

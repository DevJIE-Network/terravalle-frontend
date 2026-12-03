import { useEffect, useRef, useState } from 'react';
import { useParams } from 'react-router-dom';
import { getMyProperty, getPropertyLocation, savePropertyLocation } from '@/api';
import {
  Alert,
  Button,
  Card,
  ErrorState,
  Input,
  Loader,
  PageHeader,
} from '@/components/ui';
import { useUnsavedChanges } from '@/hooks';
import {
  ROUTES,
  buildPropertyEditPath,
  buildPropertyEstimationPath,
} from '@/utils/constants';
import { cn, focusFirstInvalid } from '@/utils/helpers';
import { coordinateChars, digitsOnly, placeNameChars } from '@/utils/inputFilters';

import {
  LOCATION_DISCLAIMER,
  LOCATION_TEXT_MAX,
  EMPTY_LOCATION_FORM,
  formatCoordinate,
  formFromLocation,
  locationFormHasChanges,
  toLocationPayload,
  validateLocationForm,
} from '@/utils/propertyLocation';
import LocationMapPanel from './LocationMapPanel';
import NearbyPlacesSection from './NearbyPlacesSection';
import PublishSteps from '@/components/property/PublishSteps';
import StepSaved from '@/components/property/StepSaved';

/** Lo que cada campo deja teclear: sin números en municipio, estado y país; solo dígitos en el C.P. */
const LOCATION_INPUT_FILTERS = {
  municipality: placeNameChars,
  state: placeNameChars,
  country: placeNameChars,
  postalCode: (value) => digitsOnly(value, 5),
  latitude: coordinateChars,
  longitude: coordinateChars,
};

/** La ubicación se captura en tres pasos cortos para no tener un formulario enorme. */
const LOCATION_STEPS = [
  { id: 'address', title: 'Dirección' },
  { id: 'point', title: 'Punto en el mapa' },
  { id: 'nearby', title: 'Lugares cercanos' },
];
const ADDRESS_FIELDS = [
  'street',
  'exteriorNumber',
  'interiorNumber',
  'neighborhood',
  'municipality',
  'state',
  'postalCode',
  'country',
];

/* ------------------------------------------------------------------ */
/* Formulario de ubicación                                             */
/* ------------------------------------------------------------------ */

/** Pasos de la ubicación: «Paso N de 3» y una pestaña por paso para ir y volver. */
function LocationStepTabs({ step, onSelect, disabled }) {
  return (
    <div className="mb-6">
      <p className="text-ink-muted text-sm">
        Paso {step + 1} de {LOCATION_STEPS.length} · {LOCATION_STEPS[step].title}
      </p>
      <ol className="mt-2 grid grid-cols-3 gap-2" aria-label="Pasos de la ubicación">
        {LOCATION_STEPS.map((item, index) => (
          <li key={item.id} className="min-w-0">
            <button
              type="button"
              onClick={() => onSelect(index)}
              disabled={disabled}
              aria-current={index === step ? 'step' : undefined}
              className="group w-full text-left disabled:cursor-not-allowed"
            >
              <span
                aria-hidden="true"
                className={cn(
                  'block h-1.5 rounded-full transition-colors',
                  index <= step ? 'bg-primary-600' : 'bg-stone-200 group-hover:bg-stone-300',
                )}
              />
              <span
                className={cn(
                  'mt-2 text-sm break-words',
                  'sr-only sm:not-sr-only sm:block',
                  index === step ? 'text-ink font-semibold' : 'text-ink-muted',
                )}
              >
                {item.title}
              </span>
            </button>
          </li>
        ))}
      </ol>
    </div>
  );
}

/** Paso 1: dirección y localidad. */
function AddressStep({ form, errors, onChange, disabled, propertyId, onNext }) {
  return (
    <Card title="Dirección de la propiedad">
      <p className="text-ink-muted mb-4 text-sm">{LOCATION_DISCLAIMER}</p>

      <fieldset className="flex flex-col gap-4" disabled={disabled}>
        <legend className="sr-only">Dirección</legend>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-[2fr_1fr_1fr]">
          <Input
            id="street"
            name="street"
            label="Calle"
            autoComplete="address-line1"
            value={form.street}
            onChange={onChange}
            error={errors.street}
            disabled={disabled}
            maxLength={LOCATION_TEXT_MAX.street}
          />
          <Input
            id="exteriorNumber"
            name="exteriorNumber"
            label="No. ext."
            placeholder="Ej. 245 o S/N"
            value={form.exteriorNumber}
            onChange={onChange}
            error={errors.exteriorNumber}
            disabled={disabled}
            maxLength={LOCATION_TEXT_MAX.exteriorNumber}
          />
          <Input
            id="interiorNumber"
            name="interiorNumber"
            label="No. int. (opcional)"
            value={form.interiorNumber}
            onChange={onChange}
            error={errors.interiorNumber}
            disabled={disabled}
            maxLength={LOCATION_TEXT_MAX.interiorNumber}
          />
        </div>

        <Input
          id="neighborhood"
          name="neighborhood"
          label="Colonia o barrio"
          value={form.neighborhood}
          onChange={onChange}
          error={errors.neighborhood}
          disabled={disabled}
          maxLength={LOCATION_TEXT_MAX.neighborhood}
        />

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Input
            id="municipality"
            name="municipality"
            label="Municipio o localidad"
            value={form.municipality}
            onChange={onChange}
            error={errors.municipality}
            disabled={disabled}
            maxLength={LOCATION_TEXT_MAX.municipality}
          />
          <Input
            id="state"
            name="state"
            label="Estado"
            value={form.state}
            onChange={onChange}
            error={errors.state}
            disabled={disabled}
            maxLength={LOCATION_TEXT_MAX.state}
          />
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Input
            id="postalCode"
            name="postalCode"
            label="Código postal"
            inputMode="numeric"
            autoComplete="postal-code"
            placeholder="Ej. 42800"
            value={form.postalCode}
            onChange={onChange}
            error={errors.postalCode}
            disabled={disabled}
            maxLength={LOCATION_TEXT_MAX.postalCode}
          />
          <Input
            id="country"
            name="country"
            label="País"
            value={form.country}
            onChange={onChange}
            error={errors.country}
            hint="Déjalo vacío para usar México."
            disabled={disabled}
            maxLength={LOCATION_TEXT_MAX.country}
          />
        </div>
      </fieldset>

      <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
        <Button variant="secondary" to={buildPropertyEditPath(propertyId)} disabled={disabled}>
          Cancelar
        </Button>
        <Button type="button" onClick={onNext} disabled={disabled}>
          Siguiente: Punto en el mapa
        </Button>
      </div>
    </Card>
  );
}

/** Paso 2: el punto exacto (mapa, GPS o coordenadas) y la referencia; aquí se guarda. */
function PointStep({
  form,
  errors,
  onChange,
  isSaving,
  saveFailed,
  location,
  onPick,
  onBack,
  children,
}) {
  const disabled = isSaving;
  return (
    <div className="flex flex-col gap-6">
      <LocationMapPanel
        location={location}
        point={{ latitude: form.latitude, longitude: form.longitude }}
        onPick={onPick}
        disabled={disabled}
      />

      <Card title="Coordenadas y referencia">
        <fieldset className="flex flex-col gap-4" disabled={disabled}>
          <legend className="sr-only">Coordenadas</legend>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Input
              id="latitude"
              name="latitude"
              label="Latitud"
              type="text"
              inputMode="text"
              autoComplete="off"
              autoCapitalize="off"
              placeholder="Ej. 20.6534"
              value={form.latitude}
              onChange={onChange}
              error={errors.latitude}
              disabled={disabled}
            />
            <Input
              id="longitude"
              name="longitude"
              label="Longitud"
              type="text"
              inputMode="text"
              autoComplete="off"
              autoCapitalize="off"
              placeholder="Ej. -105.2253"
              value={form.longitude}
              onChange={onChange}
              error={errors.longitude}
              hint="Se llenan solas al tocar el mapa o al usar tu ubicación. En México la longitud lleva «-»."
              disabled={disabled}
            />
          </div>
        </fieldset>

        <div className="mt-6 flex flex-col gap-1.5">
          <label htmlFor="formattedAddress" className="text-ink text-sm font-medium">
            Dirección completa (referencia)
          </label>
          <textarea
            id="formattedAddress"
            name="formattedAddress"
            rows={2}
            value={form.formattedAddress}
            onChange={onChange}
            disabled={disabled}
            maxLength={LOCATION_TEXT_MAX.formattedAddress}
            aria-invalid={Boolean(errors.formattedAddress)}
            aria-describedby={errors.formattedAddress ? 'formattedAddress-error' : undefined}
            className={cn(
              'text-ink w-full resize-y rounded-lg border bg-white px-3 py-2 text-base focus:ring-2 focus:outline-none',
              'disabled:cursor-not-allowed disabled:bg-stone-100',
              errors.formattedAddress
                ? 'border-red-500 focus:ring-red-200'
                : 'focus:border-primary-500 focus:ring-primary-100 border-stone-300',
            )}
          />
          {errors.formattedAddress ? (
            <p id="formattedAddress-error" role="alert" className="text-sm text-red-600">
              {errors.formattedAddress}
            </p>
          ) : (
            <p className="text-ink-muted text-xs">
              Opcional. Por ejemplo: «A una cuadra del jardín principal».
            </p>
          )}
        </div>

        <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <Button type="button" variant="secondary" onClick={onBack} disabled={disabled}>
            Atrás: Dirección
          </Button>
          <Button type="submit" loading={isSaving}>
            {saveButtonLabel(isSaving, saveFailed)}
          </Button>
        </div>

        {children && <div className="mt-6 flex flex-col gap-4">{children}</div>}
      </Card>
    </div>
  );
}

function saveButtonLabel(isSaving, saveFailed) {
  if (isSaving) return 'Guardando...';
  return saveFailed ? 'Reintentar' : 'Guardar ubicación';
}

/* ------------------------------------------------------------------ */
/* Página                                                              */
/* ------------------------------------------------------------------ */

/**
 * HU-023 · Captura de la ubicación y consulta de servicios cercanos de una propiedad.
 * Ruta: /mis-propiedades/:id/ubicacion (solo el responsable de la publicación).
 * El propertyId SIEMPRE viene de la ruta: nunca lo escribe el usuario.
 */
export default function PropertyLocationPage() {
  const { id } = useParams();

  const [view, setView] = useState('loading'); // 'loading' | 'error' | 'ready'
  const [loadError, setLoadError] = useState(null);
  const [loadAttempt, setLoadAttempt] = useState(0);

  const [property, setProperty] = useState(null);
  const [location, setLocation] = useState(null);
  const [baseline, setBaseline] = useState(EMPTY_LOCATION_FORM);
  const [form, setForm] = useState(EMPTY_LOCATION_FORM);
  const [errors, setErrors] = useState({});

  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [step, setStep] = useState(0);
  const formRef = useRef(null);

  const isDirty = locationFormHasChanges(form, baseline);
  useUnsavedChanges(isDirty && !isSaving);

  // La ubicación de propiedades ajenas responde 404 del servicio → null; aquí 
  // getMyProperty es quien marca si el usuario realmente es el responsable.
  useEffect(() => {
    let active = true;
    Promise.all([getMyProperty(id), getPropertyLocation(id)])
      .then(([loadedProperty, savedLocation]) => {
        if (!active) return;
        const loadedForm = formFromLocation(savedLocation);
        setProperty(loadedProperty);
        setLocation(savedLocation);
        setBaseline(loadedForm);
        setForm(loadedForm);
        setView('ready');
      })
      .catch((error) => {
        if (!active) return;
        setLoadError(error);
        setView('error');
      });
    return () => {
      active = false;
    };
  }, [id, loadAttempt]);

  function retryLoad() {
    setView('loading');
    setLoadError(null);
    setLoadAttempt((attempt) => attempt + 1);
  }

  function handleChange(event) {
    const { name, value } = event.target;
    // Pegar «20.6534, -105.2253» (como lo copia Google Maps) en cualquiera de los dos campos
    // llena latitud y longitud a la vez.
    const pair = /^\s*(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)\s*$/.exec(value);
    if ((name === 'latitude' || name === 'longitude') && pair) {
      setForm((current) => ({ ...current, latitude: pair[1], longitude: pair[2] }));
      setErrors((current) => ({ ...current, latitude: '', longitude: '' }));
      setSuccessMessage('');
      setSaveError('');
      return;
    }
    const filter = LOCATION_INPUT_FILTERS[name];
    setForm((current) => ({ ...current, [name]: filter ? filter(value) : value }));
    setErrors((current) => ({ ...current, [name]: '' }));
    setSuccessMessage('');
    setSaveError('');
  }

  /** Punto elegido en el mapa: llena latitud y longitud del formulario. */
  function handlePick(latitude, longitude) {
    setForm((current) => ({
      ...current,
      latitude: formatCoordinate(latitude),
      longitude: formatCoordinate(longitude),
    }));
    setErrors((current) => ({ ...current, latitude: '', longitude: '' }));
    setSuccessMessage('');
    setSaveError('');
  }

  function goToStep(next) {
    setStep(next);
    setSuccessMessage('');
    setSaveError('');
    window.scrollTo?.({ top: 0, behavior: 'smooth' });
  }

  /** «Siguiente» del paso 1: revisa solo los campos de la dirección. */
  function handleAddressNext() {
    const found = validateLocationForm(form);
    const addressErrors = Object.fromEntries(
      Object.entries(found).filter(([field]) => ADDRESS_FIELDS.includes(field)),
    );
    setErrors(addressErrors);
    if (Object.keys(addressErrors).length > 0) {
      focusFirstInvalid(formRef.current);
      return;
    }
    goToStep(1);
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (isSaving) return;
    const formElement = formRef.current ?? event.currentTarget;

    setSaveError('');
    setSuccessMessage('');

    const found = validateLocationForm(form);
    setErrors(found);
    if (Object.keys(found).length > 0) {
      // Si el problema está en la dirección, se regresa a ese paso para corregirlo.
      if (Object.keys(found).some((field) => ADDRESS_FIELDS.includes(field))) setStep(0);
      focusFirstInvalid(formElement);
      return;
    }
    // Sin cambios no hay nada que enviar, pero el usuario no debe quedarse sin respuesta.
    if (!isDirty) {
      setSuccessMessage(
        location
          ? 'La ubicación ya está guardada.'
          : 'Escribe la dirección o elige el punto en el mapa.',
      );
      return;
    }

    try {
      setIsSaving(true);
      const response = await savePropertyLocation(id, toLocationPayload(form));
      const saved = response.location ?? null;
      const savedForm = formFromLocation(saved);

      setLocation(saved);
      setBaseline(savedForm);
      setForm(savedForm);
      setErrors({});
      setSuccessMessage(response.message ?? 'Ubicación guardada correctamente.');
    } catch (error) {
      // El formulario conserva lo escrito para poder corregir y reintentar.
      const items = Array.isArray(error.details?.errors) ? error.details.errors : null;
      if (items) {
        const backendErrors = {};
        for (const item of items) {
          if (item.field in EMPTY_LOCATION_FORM) backendErrors[item.field] = item.message;
        }
        setErrors((current) => ({ ...current, ...backendErrors }));
        if (Object.keys(backendErrors).some((field) => ADDRESS_FIELDS.includes(field))) setStep(0);
        focusFirstInvalid(formElement);
      }
      setSaveError(error.details?.message ?? error.message);
    } finally {
      setIsSaving(false);
    }
  }

  const denied = accessProblem(loadError);

  return (
    <section className="mx-auto w-full max-w-5xl">
      <PageHeader
        title="Ubicación y entorno"
        description={
          property
            ? `Captura la ubicación de «${property.title}» y revisa los puntos cercanos.`
            : 'Captura la ubicación de tu propiedad y revisa los puntos cercanos.'
        }
        actions={
          <Button variant="secondary" to={ROUTES.MY_PROPERTIES}>
            Mis propiedades
          </Button>
        }
      />

      <PublishSteps current="location" propertyId={id} />

      {view === 'loading' && <Loader label="Cargando la ubicación..." className="py-16" />}

      {view === 'error' && (
        <ErrorState
          title={denied?.title ?? 'No pudimos cargar la ubicación'}
          message={denied?.message ?? loadError?.message}
          onRetry={denied ? undefined : retryLoad}
        />
      )}

      {view === 'ready' && (
        <div className="flex flex-col">
          <LocationStepTabs step={step} onSelect={goToStep} disabled={isSaving} />

          {saveError && step < 2 && (
            <div className="mb-6">
              <Alert variant="error" title="No se pudo guardar la ubicación">
                <p>{saveError}</p>
                <p className="mt-1">
                  Lo que escribiste sigue en pantalla; puedes corregirlo e intentarlo de nuevo.
                </p>
              </Alert>
            </div>
          )}

          {step < 2 && (
            <form ref={formRef} onSubmit={handleSubmit} noValidate>
              {step === 0 && (
                <AddressStep
                  form={form}
                  errors={errors}
                  onChange={handleChange}
                  disabled={isSaving}
                  propertyId={id}
                  onNext={handleAddressNext}
                />
              )}
              {step === 1 && (
                <PointStep
                  form={form}
                  errors={errors}
                  onChange={handleChange}
                  isSaving={isSaving}
                  saveFailed={Boolean(saveError)}
                  location={location}
                  onPick={handlePick}
                  onBack={() => goToStep(0)}
                >
                  {successMessage && location && (
                    <>
                      <StepSaved message={successMessage} current="location" propertyId={id} />
                      <Button type="button" variant="ghost" onClick={() => goToStep(2)}>
                        Agregar lugares cercanos (opcional)
                      </Button>
                    </>
                  )}
                  {successMessage && !location && <Alert variant="info">{successMessage}</Alert>}
                </PointStep>
              )}
            </form>
          )}

          {step === 2 && (
            <div className="flex flex-col gap-6">
              <NearbyPlacesSection propertyId={id} />
              <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
                <Button type="button" variant="secondary" onClick={() => goToStep(1)}>
                  Atrás: Punto en el mapa
                </Button>
                <Button to={buildPropertyEstimationPath(id)}>Continuar: Precio</Button>
              </div>
            </div>
          )}
        </div>
      )}
    </section>
  );
}

/** Textos del acceso denegado según el error del backend (sin mostrar datos ajenos). */
function accessProblem(error) {
  if (error?.status === 403) {
    return {
      title: 'Acceso denegado',
      message: 'No puedes administrar la ubicación de esta propiedad porque no te pertenece.',
    };
  }
  if (error?.status === 404) {
    return {
      title: 'Propiedad no encontrada',
      message: 'No encontramos esta propiedad. Puede que ya no exista o que no sea tuya.',
    };
  }
  return null;
}

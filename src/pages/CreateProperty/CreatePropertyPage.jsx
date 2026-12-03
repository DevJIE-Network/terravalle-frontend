import { useId, useState } from 'react';
import { useNavigate } from 'react-router-dom';

import { createProperty, uploadPropertyPhotos } from '@/api/property.service';
import { PhotoUploader } from '@/components/property';
import { Alert, Button, Input, PageHeader } from '@/components/ui';
import { buildPropertyDimensionsPath, PROPERTY_TYPES, ROUTES } from '@/utils/constants';
import { cn } from '@/utils/helpers';
import {
  DESCRIPTION_MAX,
  DESCRIPTION_MIN,
  descriptionError,
  formatPricePreview,
  parsePriceInput,
  priceError,
  propertyTypeError,
  titleError,
} from '@/utils/propertyRules';
import { priceChars } from '@/utils/inputFilters';

const INITIAL_FORM = {
  title: '',
  propertyTypeId: '',
  description: '',
  publicationPrice: '',
};

/** Pasos del registro. Cada uno valida solo sus campos antes de avanzar. */
const STEPS = [
  {
    id: 'basics',
    title: 'Tipo y título',
    description: '¿Qué vas a publicar y cómo lo verán los compradores en el catálogo?',
    fields: ['propertyTypeId', 'title'],
  },
  {
    id: 'details',
    title: 'Descripción y precio',
    description: 'Cuenta lo que hace especial al inmueble. El precio lo puedes definir después.',
    fields: ['description', 'publicationPrice'],
  },
  {
    id: 'photos',
    title: 'Fotografías',
    description: 'La primera foto será la portada en el catálogo. Puedes agregarlas después.',
    fields: [],
  },
];

const TYPE_HINTS = {
  Terreno: 'Lote o predio sin construir',
  Casa: 'Vivienda independiente',
  Departamento: 'Unidad en edificio o condominio',
  Otro: 'Local, bodega u otro uso',
};

const FIELD_CLASSES =
  'text-ink w-full rounded-xl border bg-white px-4 py-3 text-base shadow-xs transition focus:ring-4 focus:outline-none disabled:cursor-not-allowed disabled:bg-stone-100';

function fieldTone(error) {
  return error
    ? 'border-red-500 focus:ring-red-100'
    : 'focus:border-primary-500 focus:ring-primary-100 border-stone-300 hover:border-stone-400';
}

/** Reglas de validación por campo (los mismos mensajes que devuelve el backend). */
function validateField(name, form) {
  if (name === 'title') return titleError(form.title);
  if (name === 'propertyTypeId') return propertyTypeError(form.propertyTypeId, PROPERTY_TYPES);
  if (name === 'description') return descriptionError(form.description);
  if (name === 'publicationPrice') return priceError(form.publicationPrice);
  return '';
}

function validateFields(fields, form) {
  const errors = {};
  for (const field of fields) {
    const message = validateField(field, form);
    if (message) errors[field] = message;
  }
  return errors;
}

/**
 * Indicador de los tres pasos del registro: «Paso N de 3» y una barra por paso. En pantallas
 * angostas no se muestran los nombres (el título del paso ya aparece abajo, completo).
 */
function StepIndicator({ current }) {
  return (
    <div>
      <p className="text-ink-muted text-sm" aria-hidden="true">
        Paso {current + 1} de {STEPS.length}
      </p>
      <ol className="mt-2 grid grid-cols-3 gap-2" aria-label="Pasos del registro">
        {STEPS.map((step, index) => {
          const done = index < current;
          const active = index === current;
          return (
            <li key={step.id} aria-current={active ? 'step' : undefined} className="min-w-0">
              <span
                aria-hidden="true"
                className={cn(
                  'block h-1.5 rounded-full',
                  done || active ? 'bg-primary-600' : 'bg-stone-200',
                )}
              />
              <span
                className={cn(
                  'mt-2 text-sm break-words',
                  'sr-only sm:not-sr-only sm:block',
                  active ? 'text-ink font-semibold' : 'text-ink-muted',
                )}
              >
                {done ? `${step.title} (listo)` : step.title}
              </span>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

/** Tipo de inmueble como tarjetas seleccionables. */
function TypePicker({ value, error, disabled, onChange }) {
  const errorId = useId();
  return (
    <fieldset aria-describedby={error ? errorId : undefined}>
      <legend className="text-ink mb-2 text-sm font-medium">Tipo de propiedad</legend>
      <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,13rem),1fr))] gap-3">
        {PROPERTY_TYPES.map((type) => {
          const checked = String(type.id) === value;
          return (
            <label
              key={type.id}
              className={cn(
                'flex min-w-0 cursor-pointer flex-col gap-0.5 rounded-xl border bg-white px-4 py-3 transition',
                checked
                  ? 'border-primary-600 ring-primary-600/20 ring-2'
                  : 'border-stone-300 hover:border-stone-400',
                disabled && 'cursor-not-allowed opacity-60',
              )}
            >
              <span className="flex items-center gap-2">
                <input
                  type="radio"
                  name="propertyTypeId"
                  value={String(type.id)}
                  checked={checked}
                  disabled={disabled}
                  onChange={onChange}
                  className="accent-primary-600 size-4"
                />
                <span className="font-display text-ink min-w-0 font-semibold break-words">
                  {type.name}
                </span>
              </span>
              <span className="text-ink-muted pl-6 text-xs break-words">
                {TYPE_HINTS[type.name]}
              </span>
            </label>
          );
        })}
      </div>
      {error && (
        <p id={errorId} role="alert" className="mt-2 text-sm text-red-600">
          {error}
        </p>
      )}
    </fieldset>
  );
}

/**
 * Registro de una propiedad en tres pasos cortos (tipo y título → descripción y precio →
 * fotografías). Al guardar se crea como borrador y se continúa con sus dimensiones.
 */
export default function CreatePropertyPage() {
  const navigate = useNavigate();

  const [step, setStep] = useState(0);
  const [form, setForm] = useState(INITIAL_FORM);
  const [photos, setPhotos] = useState([]);
  const [errors, setErrors] = useState({});
  const [generalError, setGeneralError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  // Si la propiedad ya se creó pero las fotos fallaron, no se vuelve a crear al reintentar.
  const [createdId, setCreatedId] = useState(null);
  const [photoError, setPhotoError] = useState('');

  const current = STEPS[step];
  const isLastStep = step === STEPS.length - 1;

  function handleChange(event) {
    const { name } = event.target;
    // El precio solo acepta números, comas, punto y $ mientras se escribe.
    const value =
      name === 'publicationPrice' ? priceChars(event.target.value) : event.target.value;
    setForm((previous) => ({ ...previous, [name]: value }));
    setErrors((previous) => ({ ...previous, [name]: '' }));
  }

  function goNext() {
    const stepErrors = validateFields(current.fields, form);
    if (Object.keys(stepErrors).length > 0) {
      setErrors((previous) => ({ ...previous, ...stepErrors }));
      return;
    }
    setStep((index) => Math.min(index + 1, STEPS.length - 1));
  }

  /** Lleva al primer paso que tenga un campo con error. */
  function showFirstStepWithErrors(fieldErrors) {
    const index = STEPS.findIndex((item) => item.fields.some((field) => fieldErrors[field]));
    if (index >= 0) setStep(index);
  }

  function releasePhotoPreviews() {
    photos.forEach((photo) => {
      if (photo.previewUrl) URL.revokeObjectURL(photo.previewUrl);
    });
  }

  function goToDimensions(propertyId, message) {
    releasePhotoPreviews();
    void navigate(buildPropertyDimensionsPath(propertyId), {
      replace: true,
      state: { message },
    });
  }

  /** Sube las fotos de una propiedad ya creada; si fallan, explica el motivo y deja reintentar. */
  async function uploadPhotosFor(propertyId) {
    try {
      if (photos.length > 0) await uploadPropertyPhotos(propertyId, photos, setUploadProgress);
      goToDimensions(
        propertyId,
        'Propiedad registrada correctamente. Ahora captura sus dimensiones y características.',
      );
    } catch (error) {
      setUploadProgress(0);
      setPhotoError(
        `Tu propiedad ya se guardó como borrador, pero las fotos no se subieron: ${error.message} Cambia o quita la foto indicada y vuelve a intentarlo, o continúa sin fotos.`,
      );
    }
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (!isLastStep) {
      goNext();
      return;
    }
    if (isSubmitting) return;

    setGeneralError('');
    setPhotoError('');
    setUploadProgress(0);

    setIsSubmitting(true);
    try {
      if (createdId) {
        await uploadPhotosFor(createdId);
        return;
      }

      const allErrors = validateFields(
        STEPS.flatMap((item) => item.fields),
        form,
      );
      if (Object.keys(allErrors).length > 0) {
        setErrors(allErrors);
        showFirstStepWithErrors(allErrors);
        return;
      }

      const payload = {
        title: form.title.trim(),
        propertyTypeId: Number(form.propertyTypeId),
        description: form.description.trim(),
      };
      const price = parsePriceInput(form.publicationPrice);
      if (price !== null) payload.publicationPrice = price;

      let propertyId;
      try {
        const response = await createProperty(payload);
        propertyId = response.property?.id;
        if (!propertyId) {
          throw new Error('La propiedad fue creada, pero no se recibió su identificador.');
        }
      } catch (error) {
        const items = error.fieldErrors?.length
          ? error.fieldErrors
          : Array.isArray(error.details)
            ? error.details
            : [];
        const backendErrors = {};
        for (const item of items) {
          if (item.field) backendErrors[item.field] = item.message;
        }
        if (Object.keys(backendErrors).length > 0) {
          setErrors((previous) => ({ ...previous, ...backendErrors }));
          showFirstStepWithErrors(backendErrors);
        }
        setGeneralError(error.message || 'No fue posible registrar la propiedad.');
        return;
      }

      setCreatedId(propertyId);
      await uploadPhotosFor(propertyId);
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <section className="mx-auto w-full max-w-3xl">
      <PageHeader
        title="Publicar propiedad"
        description="Empieza con lo básico. Se guarda como borrador y después completas medidas, servicios y ubicación."
      />

      {generalError && (
        <div className="mb-6">
          <Alert variant="error" onClose={() => setGeneralError('')}>
            {generalError}
          </Alert>
        </div>
      )}

      <form
        onSubmit={handleSubmit}
        noValidate
        className="flex flex-col gap-6 rounded-2xl border border-stone-200 bg-white p-5 shadow-sm sm:p-8"
      >
        <StepIndicator current={step} />

        <div>
          <h2 className="text-ink text-xl">{current.title}</h2>
          <p className="text-ink-muted mt-1 text-sm">{current.description}</p>
        </div>

        {current.id === 'basics' && (
          <div className="flex flex-col gap-5">
            <TypePicker
              value={form.propertyTypeId}
              error={errors.propertyTypeId}
              disabled={isSubmitting}
              onChange={handleChange}
            />
            <Input
              id="title"
              name="title"
              label="Título de la publicación"
              value={form.title}
              onChange={handleChange}
              error={errors.title}
              placeholder="Ej. Casa con jardín en Versalles"
              disabled={isSubmitting}
            />
          </div>
        )}

        {current.id === 'details' && (
          <div className="flex flex-col gap-5">
            <div>
              <label htmlFor="description" className="text-ink mb-1.5 block text-sm font-medium">
                Descripción
              </label>
              <textarea
                id="description"
                name="description"
                value={form.description}
                onChange={handleChange}
                disabled={isSubmitting}
                rows={4}
                maxLength={DESCRIPTION_MAX}
                aria-invalid={Boolean(errors.description)}
                placeholder="Distribución, acabados, vista, qué hay cerca..."
                className={cn(FIELD_CLASSES, 'resize-y', fieldTone(errors.description))}
              />
              <div className="mt-1 flex justify-between gap-4">
                {errors.description ? (
                  <p role="alert" className="text-sm text-red-600">
                    {errors.description}
                  </p>
                ) : (
                  <span />
                )}
                <p className="text-ink-muted shrink-0 text-xs">
                  {form.description.trim().length > 0 &&
                  form.description.trim().length < DESCRIPTION_MIN
                    ? `Mínimo ${DESCRIPTION_MIN} · `
                    : ''}
                  {form.description.length}/{DESCRIPTION_MAX}
                </p>
              </div>
            </div>
            <Input
              id="publicationPrice"
              name="publicationPrice"
              type="text"
              inputMode="decimal"
              autoComplete="off"
              label="Precio de publicación (MXN)"
              value={form.publicationPrice}
              onChange={handleChange}
              error={errors.publicationPrice}
              hint={
                formatPricePreview(form.publicationPrice)
                  ? `Se publicará como ${formatPricePreview(form.publicationPrice)}.`
                  : 'Opcional. Puedes escribirlo con o sin comas; después lo comparas con la estimación.'
              }
              placeholder="Ej. 4,500,000"
              disabled={isSubmitting}
            />
          </div>
        )}

        {current.id === 'photos' && (
          <div className="flex flex-col gap-4">
            {photoError && (
              <Alert variant="error" title="Las fotos no se subieron">
                <p>{photoError}</p>
                <Button
                  variant="secondary"
                  size="sm"
                  className="mt-3"
                  disabled={isSubmitting}
                  onClick={() =>
                    goToDimensions(
                      createdId,
                      'Propiedad registrada sin fotos. Puedes agregarlas después desde Mis propiedades.',
                    )
                  }
                >
                  Continuar sin fotos
                </Button>
              </Alert>
            )}
            <PhotoUploader photos={photos} setPhotos={setPhotos} disabled={isSubmitting} />

            {isSubmitting && photos.length > 0 && uploadProgress > 0 && (
              <div className="space-y-2">
                <div className="flex justify-between text-sm">
                  <span>Subiendo fotografías...</span>
                  <span>{uploadProgress}%</span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-stone-200">
                  <div
                    className="bg-primary-600 h-full transition-all duration-300"
                    style={{ width: `${uploadProgress}%` }}
                  />
                </div>
              </div>
            )}
          </div>
        )}

        <div className="flex flex-col-reverse gap-3 border-t border-stone-200 pt-5 sm:flex-row sm:items-center sm:justify-between">
          <Button
            type="button"
            variant="ghost"
            disabled={isSubmitting}
            onClick={() => void navigate(ROUTES.MY_PROPERTIES)}
          >
            Cancelar
          </Button>
          <div className="flex flex-col-reverse gap-3 sm:flex-row">
            {step > 0 && !createdId && (
              <Button
                type="button"
                variant="secondary"
                disabled={isSubmitting}
                onClick={() => setStep((index) => index - 1)}
              >
                Atrás
              </Button>
            )}
            {isLastStep ? (
              <Button type="submit" loading={isSubmitting} disabled={isSubmitting}>
                {isSubmitting ? 'Guardando...' : createdId ? 'Subir fotos' : 'Guardar propiedad'}
              </Button>
            ) : (
              <Button type="submit">Siguiente</Button>
            )}
          </div>
        </div>
      </form>
    </section>
  );
}

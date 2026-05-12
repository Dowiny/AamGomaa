import { useCallback } from "react";
import { useParams } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useDropzone } from "react-dropzone";
import { CheckCircle2, UploadCloud, FileText, AlertTriangle, Loader2 } from "lucide-react";
import clsx from "clsx";
import { api, DocumentInfo } from "@/lib/api";
import CompletenessMeter from "@/components/CompletenessMeter";

const REQUIRED = [
  ["D1_title_deed", "Title Deed", "عقد التمليك or شهادة التسجيل"],
  ["D2_title_search", "Title Search", "Encumbrances / liens"],
  ["D3_tax_records", "Tax Records", "مديرية الضرائب العقارية"],
  ["D4_property_survey", "Property Survey", "Boundaries + zoning"],
  ["D5_soil_map", "Soil Map", "MALR classification"],
  ["D6_yield_history", "Yield History", "APH or sales receipts"],
  ["D8_owner_identity", "Owner Identity", "National ID (الرقم القومي)"],
  ["D9_active_use_declaration", "Active Use Declaration", "Crops + harvest cycles"],
] as const;

const OPTIONAL = [
  ["D7_lease_agreement", "Lease Agreement"],
  ["O1_env_assessment", "Phase I Environmental"],
  ["O2_water_rights", "Water Rights + Well Logs"],
  ["O3_irrigation_map", "Irrigation Map"],
  ["O4_soil_test", "Soil Test Results"],
  ["O5_pesticide_records", "Pesticide Records"],
  ["O6_water_quality", "Water Quality Tests"],
  ["O7_organic_cert", "Organic Certification"],
  ["O8_past_land_use", "Past Land Use Records"],
] as const;

export default function DocumentCenter() {
  const { listingId = "" } = useParams();
  const qc = useQueryClient();

  const docsQ = useQuery({
    queryKey: ["documents", listingId],
    queryFn: () => api.listDocuments(listingId),
    enabled: !!listingId,
  });
  const completenessQ = useQuery({
    queryKey: ["completeness", listingId],
    queryFn: () => api.getCompleteness(listingId),
    enabled: !!listingId,
  });

  const docs = docsQ.data || [];
  const docsByType: Record<string, DocumentInfo | undefined> = Object.fromEntries(
    docs.map((d) => [d.document_type, d])
  );

  return (
    <div className="container-narrow py-8 space-y-6">
      <header>
        <h1 className="font-display text-3xl text-ink">Document Center</h1>
        <p className="text-sm text-mute">
          Drag files into the slots below. Each upload triggers OCR (English + Arabic) and updates your FarmScore.
        </p>
      </header>

      {completenessQ.data && (
        <div className="surface p-5">
          <CompletenessMeter
            pct={completenessQ.data.completeness_pct}
            uploadedRequired={completenessQ.data.uploaded_required}
            uploadedOptional={completenessQ.data.uploaded_optional}
            missingRequired={completenessQ.data.missing_required}
            missingOptional={completenessQ.data.missing_optional}
            showSlots
          />
        </div>
      )}

      <section>
        <h2 className="text-base font-medium text-ink mb-3">Required documents</h2>
        <div className="grid md:grid-cols-2 gap-3">
          {REQUIRED.map(([type, name, hint]) => (
            <DocSlot
              key={type}
              type={type}
              name={name}
              hint={hint}
              listingId={listingId}
              existing={docsByType[type]}
              onChange={() => {
                qc.invalidateQueries({ queryKey: ["documents", listingId] });
                qc.invalidateQueries({ queryKey: ["completeness", listingId] });
              }}
            />
          ))}
        </div>
      </section>

      <section>
        <h2 className="text-base font-medium text-ink mb-3">Optional documents (boost sub-scores)</h2>
        <div className="grid md:grid-cols-2 gap-3">
          {OPTIONAL.map(([type, name]) => (
            <DocSlot
              key={type}
              type={type}
              name={name}
              hint=""
              listingId={listingId}
              existing={docsByType[type]}
              onChange={() => {
                qc.invalidateQueries({ queryKey: ["documents", listingId] });
                qc.invalidateQueries({ queryKey: ["completeness", listingId] });
              }}
            />
          ))}
        </div>
      </section>
    </div>
  );
}

function DocSlot({
  type, name, hint, listingId, existing, onChange,
}: {
  type: string; name: string; hint: string; listingId: string;
  existing: DocumentInfo | undefined; onChange: () => void;
}) {
  const upload = useMutation({
    mutationFn: (file: File) => api.uploadDocument({ listingId, documentType: type, file }),
    onSuccess: (doc) => {
      onChange();
      api.ingestDocument(doc.id, true).finally(onChange);
    },
  });

  const onDrop = useCallback(
    (files: File[]) => {
      if (files[0]) upload.mutate(files[0]);
    },
    [upload]
  );
  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    multiple: false,
    accept: { "application/pdf": [".pdf"], "image/*": [".jpg", ".jpeg", ".png"] },
  });

  const status = upload.isPending ? "processing" : existing?.upload_status;

  return (
    <div className="surface p-3 flex gap-3">
      <div
        {...getRootProps()}
        className={clsx(
          "flex-1 rounded-md border-2 border-dashed p-3 cursor-pointer transition",
          isDragActive ? "border-primary bg-primary-50" : "border-line hover:bg-bg",
          status === "verified" && "border-risk-low/40 bg-risk-low/5",
          status === "flagged" && "border-risk-speculative/40 bg-risk-speculative/5"
        )}
      >
        <input {...getInputProps()} />
        <div className="flex items-start gap-3">
          <DocIcon status={status} />
          <div className="flex-1 min-w-0">
            <div className="text-sm font-medium text-ink">{name}</div>
            {hint && <div className="text-[11px] text-mute mt-0.5">{hint}</div>}
            {existing && (
              <div className="text-[10px] text-mute mt-1 truncate">
                {(existing.file_url || "").split(/[\\/]/).pop()} · {status}
              </div>
            )}
            {!existing && (
              <div className="text-[10px] text-mute mt-1">Drop a PDF/PNG/JPG or click to browse</div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function DocIcon({ status }: { status: string | undefined }) {
  if (status === "verified") return <CheckCircle2 size={20} className="text-risk-low" />;
  if (status === "flagged") return <AlertTriangle size={20} className="text-risk-speculative" />;
  if (status === "processing") return <Loader2 size={20} className="text-accent animate-spin" />;
  if (status === "uploaded") return <FileText size={20} className="text-accent" />;
  return <UploadCloud size={20} className="text-mute" />;
}

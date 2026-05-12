import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useCallback } from "react";
import { useParams } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useDropzone } from "react-dropzone";
import { CheckCircle2, UploadCloud, FileText, AlertTriangle, Loader2 } from "lucide-react";
import clsx from "clsx";
import { api } from "@/lib/api";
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
];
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
];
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
    const docsByType = Object.fromEntries(docs.map((d) => [d.document_type, d]));
    return (_jsxs("div", { className: "container-narrow py-8 space-y-6", children: [_jsxs("header", { children: [_jsx("h1", { className: "font-display text-3xl text-ink", children: "Document Center" }), _jsx("p", { className: "text-sm text-mute", children: "Drag files into the slots below. Each upload triggers OCR (English + Arabic) and updates your FarmScore." })] }), completenessQ.data && (_jsx("div", { className: "surface p-5", children: _jsx(CompletenessMeter, { pct: completenessQ.data.completeness_pct, uploadedRequired: completenessQ.data.uploaded_required, uploadedOptional: completenessQ.data.uploaded_optional, missingRequired: completenessQ.data.missing_required, missingOptional: completenessQ.data.missing_optional, showSlots: true }) })), _jsxs("section", { children: [_jsx("h2", { className: "text-base font-medium text-ink mb-3", children: "Required documents" }), _jsx("div", { className: "grid md:grid-cols-2 gap-3", children: REQUIRED.map(([type, name, hint]) => (_jsx(DocSlot, { type: type, name: name, hint: hint, listingId: listingId, existing: docsByType[type], onChange: () => {
                                qc.invalidateQueries({ queryKey: ["documents", listingId] });
                                qc.invalidateQueries({ queryKey: ["completeness", listingId] });
                            } }, type))) })] }), _jsxs("section", { children: [_jsx("h2", { className: "text-base font-medium text-ink mb-3", children: "Optional documents (boost sub-scores)" }), _jsx("div", { className: "grid md:grid-cols-2 gap-3", children: OPTIONAL.map(([type, name]) => (_jsx(DocSlot, { type: type, name: name, hint: "", listingId: listingId, existing: docsByType[type], onChange: () => {
                                qc.invalidateQueries({ queryKey: ["documents", listingId] });
                                qc.invalidateQueries({ queryKey: ["completeness", listingId] });
                            } }, type))) })] })] }));
}
function DocSlot({ type, name, hint, listingId, existing, onChange, }) {
    const upload = useMutation({
        mutationFn: (file) => api.uploadDocument({ listingId, documentType: type, file }),
        onSuccess: (doc) => {
            onChange();
            api.ingestDocument(doc.id, true).finally(onChange);
        },
    });
    const onDrop = useCallback((files) => {
        if (files[0])
            upload.mutate(files[0]);
    }, [upload]);
    const { getRootProps, getInputProps, isDragActive } = useDropzone({
        onDrop,
        multiple: false,
        accept: { "application/pdf": [".pdf"], "image/*": [".jpg", ".jpeg", ".png"] },
    });
    const status = upload.isPending ? "processing" : existing?.upload_status;
    return (_jsx("div", { className: "surface p-3 flex gap-3", children: _jsxs("div", { ...getRootProps(), className: clsx("flex-1 rounded-md border-2 border-dashed p-3 cursor-pointer transition", isDragActive ? "border-primary bg-primary-50" : "border-line hover:bg-bg", status === "verified" && "border-risk-low/40 bg-risk-low/5", status === "flagged" && "border-risk-speculative/40 bg-risk-speculative/5"), children: [_jsx("input", { ...getInputProps() }), _jsxs("div", { className: "flex items-start gap-3", children: [_jsx(DocIcon, { status: status }), _jsxs("div", { className: "flex-1 min-w-0", children: [_jsx("div", { className: "text-sm font-medium text-ink", children: name }), hint && _jsx("div", { className: "text-[11px] text-mute mt-0.5", children: hint }), existing && (_jsxs("div", { className: "text-[10px] text-mute mt-1 truncate", children: [(existing.file_url || "").split(/[\\/]/).pop(), " \u00B7 ", status] })), !existing && (_jsx("div", { className: "text-[10px] text-mute mt-1", children: "Drop a PDF/PNG/JPG or click to browse" }))] })] })] }) }));
}
function DocIcon({ status }) {
    if (status === "verified")
        return _jsx(CheckCircle2, { size: 20, className: "text-risk-low" });
    if (status === "flagged")
        return _jsx(AlertTriangle, { size: 20, className: "text-risk-speculative" });
    if (status === "processing")
        return _jsx(Loader2, { size: 20, className: "text-accent animate-spin" });
    if (status === "uploaded")
        return _jsx(FileText, { size: 20, className: "text-accent" });
    return _jsx(UploadCloud, { size: 20, className: "text-mute" });
}

import { useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  CheckCircle2,
  FileText,
  FileUp,
  Image as ImageIcon,
  Loader2,
  PenLine,
  ShieldCheck
} from 'lucide-react';
import { publicApi } from '../services/api';
import { extractErrorMessage } from '../utils/format';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import TimetableFlowStepper from '../components/TimetableFlowStepper';
import NeoBadge from '../components/NeoBadge';

const ALLOWED_TYPES = new Set(['application/pdf', 'image/jpeg', 'image/jpg', 'image/png']);
const ALLOWED_EXTS = ['.pdf', '.jpg', '.jpeg', '.png'];
const MAX_SIZE_BYTES = 30 * 1024 * 1024;

const STATE_CONFIG = {
  waiting: {
    label: 'Waiting for upload',
    badge: 'cream',
    description: 'Drop your DU admit card PDF or image (JPG/PNG) below to begin.'
  },
  uploaded: {
    label: 'File uploaded',
    badge: 'blue',
    description: 'File validated and transferred securely. Preparing extraction...'
  },
  processing: {
    label: 'Processing admit card',
    badge: 'yellow',
    description: 'Extracting course, semester, subject names, and paper codes...'
  },
  extracted: {
    label: 'Information extracted',
    badge: 'green',
    description: 'Extraction complete! Redirecting to verification...'
  },
  failed: {
    label: 'Processing failed',
    badge: 'red',
    description: 'Could not process this file. Please try another file or enter codes manually.'
  }
};

export default function AdmitCardUploadPage() {
  useDocumentTitle('Upload Admit Card');
  const navigate = useNavigate();
  const fileInputRef = useRef(null);

  const [status, setStatus] = useState('waiting');
  const [selectedFile, setSelectedFile] = useState(null);
  const [dragActive, setDragActive] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [errorMessage, setErrorMessage] = useState('');

  const validateFile = (file) => {
    if (!file) return 'No file selected.';
    const lowerName = (file.name || '').toLowerCase();
    const hasValidExt = ALLOWED_EXTS.some((ext) => lowerName.endsWith(ext));
    if (!ALLOWED_TYPES.has(file.type) && !hasValidExt) {
      return 'Invalid file type. Only PDF, JPG, JPEG, and PNG files are accepted.';
    }
    if (file.size > MAX_SIZE_BYTES) {
      return 'File size exceeds the maximum limit of 30 MB.';
    }
    if (file.size === 0) {
      return 'Selected file is empty.';
    }
    return '';
  };

  const handleFileProcess = async (file) => {
    setErrorMessage('');
    const validationErr = validateFile(file);
    if (validationErr) {
      setSelectedFile(null);
      setStatus('failed');
      setErrorMessage(validationErr);
      return;
    }

    setSelectedFile(file);
    setUploadProgress(0);
    setStatus('waiting');

    try {
      const formData = new FormData();
      formData.append('file', file);

      const uploadRes = await publicApi.uploadAdmitCard(formData, (progressEvent) => {
        if (progressEvent.total) {
          const pct = Math.round((progressEvent.loaded * 100) / progressEvent.total);
          setUploadProgress(pct);
        }
      });

      setUploadProgress(100);
      setStatus('uploaded');

      // Short pause so state transition is clear, then run extraction
      setStatus('processing');
      const extractRes = await publicApi.extractAdmitCard({
        fileToken: uploadRes.fileToken
      });

      setStatus('extracted');
      const extractedPayload = {
        ...extractRes.extracted,
        fileName: file.name
      };
      sessionStorage.setItem('du_admit_extracted', JSON.stringify(extractedPayload));

      navigate('/verify', { state: { extracted: extractedPayload } });
    } catch (err) {
      setStatus('failed');
      setErrorMessage(extractErrorMessage(err, 'Failed to process admit card.'));
    }
  };

  const onDrop = (e) => {
    e.preventDefault();
    setDragActive(false);
    const file = e.dataTransfer?.files?.[0];
    if (file) {
      handleFileProcess(file);
    }
  };

  const handleManualFallback = () => {
    const emptyPayload = {
      studentName: '',
      courseId: '',
      courseName: '',
      semester: 'Semester IV',
      examinationSession: '',
      subjects: [{ paperCode: '', subjectName: '' }],
      warnings: ['Manual entry mode: Enter your paper codes from your DU admit card below.'],
      extractionMethod: 'manual'
    };
    sessionStorage.setItem('du_admit_extracted', JSON.stringify(emptyPayload));
    navigate('/verify', { state: { extracted: emptyPayload } });
  };

  const currentConfig = STATE_CONFIG[status];

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
      <TimetableFlowStepper currentStep={1} />

      <div className="neo-card neo-hero-enter bg-white p-5 sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b-[3px] border-black pb-5">
          <div>
            <NeoBadge variant="purple">NO LOGIN NEEDED</NeoBadge>
            <h1 className="mt-2 font-display text-[clamp(1.65rem,1.1rem+2.2vw,2.35rem)] font-bold uppercase tracking-tight">
              Upload Your DU Admit Card
            </h1>
            <p className="mt-2 text-sm font-medium text-black/80">
              Supports official DU admit cards in PDF, JPG, JPEG, or PNG format (Maximum file size: 30 MB).
            </p>
          </div>
          <NeoBadge variant={currentConfig.badge}>{currentConfig.label}</NeoBadge>
        </div>

        {/* Status announcement region */}
        <div role="status" aria-live="polite" className="mt-5 border-2 border-black bg-cream p-4">
          <div className="flex items-center gap-3">
            {status === 'processing' && <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />}
            {status === 'extracted' && <CheckCircle2 className="h-5 w-5 text-black" aria-hidden="true" />}
            {status === 'failed' && <AlertCircle className="h-5 w-5 text-neo-red" aria-hidden="true" />}
            <div>
              <p className="font-display text-sm font-bold uppercase">{currentConfig.label}</p>
              <p className="text-xs font-medium text-black/80">{currentConfig.description}</p>
            </div>
          </div>

          {(status === 'uploaded' || status === 'processing' || (uploadProgress > 0 && status === 'waiting')) && (
            <div className="mt-3">
              <label htmlFor="admit-upload-progress" className="mb-1 block text-xs font-bold uppercase">
                {status === 'processing'
                  ? 'Running PDF / OCR text extraction...'
                  : `Uploading file: ${uploadProgress}%`}
              </label>
              <progress
                id="admit-upload-progress"
                className="neo-progress"
                value={status === 'processing' ? undefined : uploadProgress}
                max={100}
              />
            </div>
          )}
        </div>

        {errorMessage && (
          <div
            role="alert"
            className="mt-5 flex items-start gap-3 border-[3px] border-black bg-neo-red p-4 text-white shadow-neo-sm"
          >
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
            <div>
              <p className="font-display text-sm font-bold uppercase">Upload / Extraction Error</p>
              <p className="text-sm font-medium">{errorMessage}</p>
            </div>
          </div>
        )}

        {/* Drag and Drop Area */}
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDragActive(true);
          }}
          onDragLeave={() => setDragActive(false)}
          onDrop={onDrop}
          className={`neo-box-hover mt-6 border-[3px] border-dashed border-black p-5 text-center transition-colors sm:p-8 ${
            dragActive ? 'bg-neo-yellow' : 'bg-cream'
          }`}
        >
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center border-[3px] border-black bg-neo-purple shadow-neo-sm">
            <FileUp className="h-8 w-8 text-black" aria-hidden="true" />
          </div>

          <h2 className="font-display text-xl font-bold uppercase">
            Drag & Drop Your Admit Card Here
          </h2>
          <p className="mt-1 text-sm font-medium text-black/75">
            Accepted formats: PDF, JPG, JPEG, PNG • Maximum file size: 30 MB
          </p>

          {selectedFile && (
            <div className="mx-auto mt-4 inline-flex items-center gap-2 border-2 border-black bg-white px-3 py-1.5 text-xs font-bold">
              {selectedFile.type === 'application/pdf' ? (
                <FileText className="h-4 w-4" aria-hidden="true" />
              ) : (
                <ImageIcon className="h-4 w-4" aria-hidden="true" />
              )}
              <span>{selectedFile.name}</span>
              <span className="font-mono text-black/65">
                ({(selectedFile.size / 1024).toFixed(0)} KB)
              </span>
            </div>
          )}

          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <input
              ref={fileInputRef}
              id="admit-card-file-input"
              type="file"
              accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png"
              className="visually-hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) handleFileProcess(file);
                e.target.value = '';
              }}
            />
            <button
              type="button"
              disabled={status === 'processing'}
              onClick={() => fileInputRef.current?.click()}
              className="neo-btn bg-neo-yellow text-sm text-black"
            >
              <FileUp className="h-4 w-4" aria-hidden="true" />
              Select PDF or Image
            </button>

            <button
              type="button"
              disabled={status === 'processing'}
              onClick={handleManualFallback}
              className="neo-btn bg-white text-sm text-black"
            >
              <PenLine className="h-4 w-4" aria-hidden="true" />
              Enter Paper Codes Manually
            </button>
          </div>
        </div>

        {/* Privacy note */}
        <div className="mt-6 flex items-start gap-3 border-2 border-black bg-neo-green/40 p-4">
          <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
          <p className="text-xs font-semibold leading-relaxed">
            <strong>Privacy Guarantee:</strong> Your admit card is processed in a temporary folder
            solely to extract paper codes and subject names, and is deleted immediately after
            extraction. No student data is stored on our servers.
          </p>
        </div>
      </div>
    </div>
  );
}

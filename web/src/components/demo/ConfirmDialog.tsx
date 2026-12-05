import { useLanguage } from '../../features/i18n'
import { demoTranslations } from '../../features/i18n/demoTranslations'
import { Button } from '../ui/Button'
import { AlertTriangleIcon } from '../ui/icons'
import { Modal } from './Modal'

interface ConfirmDialogProps {
  open: boolean
  title: string
  description: string
  onCancel: () => void
  onConfirm: () => void
  confirmLabel?: string
}

export function ConfirmDialog({
  open,
  title,
  description,
  onCancel,
  onConfirm,
  confirmLabel,
}: ConfirmDialogProps) {
  const { language } = useLanguage()
  const copy = demoTranslations[language]

  return (
    <Modal
      open={open}
      title={title}
      onClose={onCancel}
      closeLabel={copy.common.close}
      footer={
        <>
          <Button variant="outline" onClick={onCancel}>
            {copy.common.cancel}
          </Button>
          <Button onClick={onConfirm}>
            {confirmLabel ?? copy.common.confirm}
          </Button>
        </>
      }
    >
      <div className="flex items-start gap-3">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-2xl bg-red-50 text-red-600">
          <AlertTriangleIcon className="size-5" />
        </span>
        <p className="text-sm leading-7 text-campus-navy/70">{description}</p>
      </div>
    </Modal>
  )
}

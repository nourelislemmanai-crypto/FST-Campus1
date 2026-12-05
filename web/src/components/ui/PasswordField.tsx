import { useState, type ComponentProps } from 'react'
import { useLanguage } from '../../features/i18n'
import { cn } from '../../utils/cn'
import { FormField } from './FormField'
import { EyeIcon, EyeOffIcon } from './icons'

type PasswordFieldProps = Omit<
  ComponentProps<typeof FormField>,
  'type' | 'trailing'
>

/**
 * Password input with an accessible show/hide control.
 * The toggle uses logical positioning so it stays correct in RTL layouts.
 */
export function PasswordField({ disabled, ...props }: PasswordFieldProps) {
  const { t } = useLanguage()
  const [visible, setVisible] = useState(false)

  return (
    <FormField
      {...props}
      disabled={disabled}
      type={visible ? 'text' : 'password'}
      trailing={
        <button
          type="button"
          onClick={() => setVisible((current) => !current)}
          aria-label={visible ? t.auth.hidePassword : t.auth.showPassword}
          title={visible ? t.auth.hidePassword : t.auth.showPassword}
          aria-pressed={visible}
          disabled={disabled}
          className={cn(
            'inline-flex size-8 items-center justify-center rounded-lg text-campus-navy/50 transition-colors',
            'hover:bg-campus-navy/5 hover:text-campus-navy',
            'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-campus-blue',
            'disabled:pointer-events-none disabled:opacity-40',
          )}
        >
          {visible ? (
            <EyeOffIcon className="size-4" />
          ) : (
            <EyeIcon className="size-4" />
          )}
        </button>
      }
    />
  )
}

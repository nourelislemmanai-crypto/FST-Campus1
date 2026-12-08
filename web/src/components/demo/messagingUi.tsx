import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Badge } from '../ui/Badge'
import { Button } from '../ui/Button'
import { demoPersonById } from '../../features/demo/messaging'
import { messagingRefusalText } from '../../features/demo/messagingRefusal'
import { startPrivateConversation } from '../../features/demo/messagingService'
import { useDemoCopy } from '../../features/demo/useDemoCopy'
import { useDemoIdentity } from '../../features/auth/useDemoIdentity'
import { cn } from '../../utils/cn'

/**
 * Lot 4 (L4.1) — pièces UI partagées de la messagerie interne démo :
 * badge de rôle exact (jamais inventé : un participant seedé sans id
 * n'a pas de badge de rôle), texte de refus localisé, et bouton
 * « Message » des points d'entrée (annuaire, profil, auteur d'un
 * post Community). Le bouton passe par le service gardé
 * (`startPrivateConversation`) : création ou réutilisation du fil
 * privé existant (désarchivé pour l'acteur), refus poli si bloqué
 * ou si « qui peut me contacter » est fermé — jamais de doublon,
 * jamais un destinataire club (seules les personnes de l'annuaire
 * démo sont acceptées par la couche données).
 */

/** Badge de rôle plateforme d'une personne connue, ou rien. */
export function PersonRoleBadge({
  userId,
  className,
}: {
  userId: string | null | undefined
  className?: string
}) {
  const { copy } = useDemoCopy()
  if (!userId) return null
  const person = demoPersonById(userId)
  if (!person) return null
  const tone =
    person.role === 'teacher'
      ? 'teal'
      : person.role === 'admin'
        ? 'accent'
        : 'blue'
  return (
    <Badge tone={tone} className={className}>
      {copy.community.roles[person.role]}
    </Badge>
  )
}

interface MessageEntryButtonProps {
  /** Id d'une personne de l'annuaire démo (jamais un club). */
  targetId: string
  label?: string
  variant?: 'primary' | 'secondary' | 'outline' | 'ghost'
  size?: 'sm' | 'md' | 'lg'
  className?: string
}

/**
 * Bouton « Message » : crée ou rouvre la conversation privée avec la
 * personne puis navigue vers le fil (`?conversation=`). Invisible
 * pour un visiteur, pour soi-même et pour un id inconnu — les
 * pages affichent alors leur propre note honnête (connexion,
 * « c'est vous », refus de confidentialité…). Un refus du service
 * (blocage, confidentialité fermée) s'affiche sous le bouton.
 */
export function MessageEntryButton({
  targetId,
  label,
  variant = 'primary',
  size = 'sm',
  className,
}: MessageEntryButtonProps) {
  const { copy } = useDemoCopy()
  const { sessionProfileId, isLoggedIn } = useDemoIdentity()
  const navigate = useNavigate()
  const [busy, setBusy] = useState(false)
  const [refusal, setRefusal] = useState('')

  if (
    !isLoggedIn ||
    sessionProfileId === null ||
    sessionProfileId === targetId ||
    demoPersonById(targetId) === null ||
    demoPersonById(sessionProfileId) === null
  ) {
    return null
  }

  const handleClick = async () => {
    setBusy(true)
    setRefusal('')
    try {
      const result = await startPrivateConversation(
        sessionProfileId,
        targetId,
      )
      if (result.ok) {
        navigate(
          `/modules/messages?conversation=${result.value.conversation.id}`,
        )
      } else {
        setRefusal(messagingRefusalText(copy, result.reason))
      }
    } finally {
      setBusy(false)
    }
  }

  return (
    <span className={cn('inline-flex flex-col items-start gap-1.5', className)}>
      <Button
        variant={variant}
        size={size}
        disabled={busy}
        onClick={() => void handleClick()}
      >
        {label ?? copy.directory.message}
      </Button>
      {refusal ? (
        <span role="alert" className="text-xs font-medium text-red-600">
          {refusal}
        </span>
      ) : null}
    </span>
  )
}

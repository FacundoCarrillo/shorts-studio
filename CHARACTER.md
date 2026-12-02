# Bruno — Protagonista oficial del canal

> Canal: **"Dilemas con plata y contratos imposibles"**.
> Este archivo reemplaza al personaje "Leo" de la v1 (ya no se usa).

**Implementación:** `src/components/Character25D.jsx` → `role: 'bruno'` (`dad` queda como alias legacy, no usarlo en guiones nuevos).

## Diseño base fijo (no modificar entre videos)

| Elemento | Valor fijo |
| :--- | :--- |
| Cabeza | Círculo blanco `#FFFFFF` (r = 72), contorno negro de 4px, sombra cel-shading `#DCE4EE` del lado izquierdo |
| Mechón | 3 puntas negras despeinadas arriba de la cabeza (trazo de 6px) |
| Remera | Coral/naranja `#E76F51`, sombra `#C45135` |
| Pantalón | Gris `#4A5568` |
| Calzado | Pantuflas celestes `#72EFDD` |
| Extremidades | Finas y articuladas (hombro/codo, cadera/rodilla), manos redondas blancas |
| Animación base | Respiración constante + parpadeo automático cada ~82 cuadros |

## Expresiones disponibles
`neutral`, `happy`, `smirk`, `confused`, `exhausted` (ojeras), `paranoid` (ojeras + pupilas inquietas + gota de sudor), `shocked`, `angry`.

## Acciones disponibles
`idle`, `walking`, `celebrating`, `pointing`, `panicking`, `coffee`, `phone`, `signing`, `guarding`, `blocking`.

## Elenco secundario permitido
`boss` / `banker` (traje y corbata), `police`, `thief` (pasamontañas, acción `stealing`), `reporter`.

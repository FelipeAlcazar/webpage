"use client";

import React from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';

interface CollapseProps {
  open: boolean;
  children: React.ReactNode;
  className?: string;
}

/**
 * Despliega y repliega su contenido con una transicion de altura.
 *
 * El contenido se desmonta al cerrarse, no se queda oculto: asi no lo leen los
 * lectores de pantalla ni lo encuentra la busqueda del navegador.
 *
 * `overflow: hidden` es lo que recorta el contenido mientras la altura crece,
 * y de paso aplana el espacio 3D, asi que aqui dentro no se usa `translateZ`.
 *
 * Con "reducir movimiento" activado aparece y desaparece sin animacion.
 */
const Collapse: React.FC<CollapseProps> = ({ open, children, className }) => {
  const reducedMotion = useReducedMotion();

  return (
    <AnimatePresence initial={false}>
      {open && (
        <motion.div
          key="content"
          initial={reducedMotion ? false : { height: 0, opacity: 0 }}
          animate={{ height: 'auto', opacity: 1 }}
          exit={reducedMotion ? { opacity: 0 } : { height: 0, opacity: 0 }}
          transition={{
            duration: reducedMotion ? 0 : 0.28,
            ease: [0.4, 0, 0.2, 1],
          }}
          style={{ overflow: 'hidden' }}
          className={className}
        >
          {children}
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export default Collapse;

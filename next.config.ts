import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // O indicador "N" (só em desenvolvimento) tapava o botão Sair da barra lateral.
  // Os erros de compilação e de execução continuam a aparecer.
  devIndicators: false,
};

export default nextConfig;

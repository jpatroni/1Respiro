# 1Respiro

Demo para hackathon: una pausa con respiración guiada por video y audio original.

## Uso

Elegí **Sin pausas** y tocá **Respirá** para iniciar el video con sonido. Podés
silenciarlo y ajustar el volumen. **Cuadrada** usa la guía visual de cuatro fases.
También podés elegir un fondo local y guardar tu ritmo en este dispositivo.

## Desarrollo con Visual Studio

Abrí `unRespiro.slnx`. Requiere el SDK de .NET 10 y la carga de trabajo
**ASP.NET and web development**.

```sh
dotnet run --project unRespiro --launch-profile http
```

## Demo estática en GitHub Pages

La carpeta `docs/` contiene la guía sin dependencia de un servidor .NET.
Se genera a partir de la pantalla Razor, sus estilos y sus archivos estáticos:

```sh
python scripts/build_demo.py
```

Después de modificar la guía, ejecutá ese comando y subí también `docs/`.
En GitHub Pages, seleccioná la rama `main` y la carpeta `/docs`.
Los enlaces son relativos para admitir la ruta del repositorio.

El video y audio se incluyen en la demo. El navegador prepara una copia local
para posteriores visitas sin conexión; la primera visita requiere internet.

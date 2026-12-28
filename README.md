# Black hole

A black hole in the browser where every pixel follows a real light path through curved space. Scroll to fall in.

![A black hole with a glowing disk](images/near.jpg)

| From far away | Close to the photon ring |
| --- | --- |
| ![The disk seen almost edge-on](images/far.jpg) | ![The horizon filling the view](images/closer.jpg) |

## Run it

Any static server works. There is nothing to install or build, and no library is used.

```sh
python3 -m http.server 8000
# -> http://localhost:8000
```

Scroll to fall in, drag to look from another side, and **click to drop in a star**.

![A star being torn into a stream](images/star.jpg)

## What you are seeing

- **The arch over the shadow** is the far side of the disk. Light from behind the hole bends up and over it.
- **The thin bright ring** is light that circled the hole before escaping.
- **One side is brighter and bluer** because gas there races toward you at up to half the speed of light. The other side is dimmed and reddened as it moves away.
- **The inner edge of the disk** sits at 3 horizon radii, the closest stable orbit around a hole that does not spin.
- **The disk turns** at true relative speeds: the inside races, the outside lags. Bright flares ride along, and you see the far side slightly later because its light has further to travel.
- **A dropped star** is 2,600 separate bits, each on its own orbit around the hole. Gravity pulls the near side harder than the far side, so the star is drawn out into a stream. Some of it falls in and the rest joins the disk.
- **The faint blue beams** are jets of fast gas, brighter on the side pointing toward you.
- **The readout** shows how slowly your clock would run while hovering at that distance.

## How it works

For each pixel the shader steps a ray through Schwarzschild spacetime, using the exact light-bending equation in Cartesian form. The camera's view is first corrected for an observer hovering near the hole. Along the way the ray gathers light from a thin volume of gas whose temperature follows the standard thin-disk profile, shifted in colour and brightness by motion and gravity. Frames are blended over time to remove noise, and the resolution adapts to the device.

`matter.js` solves the orbit equation for the star's debris and draws it into a map of the orbital plane, which the light paths read, so the stream is bent and doubled by gravity like everything else.

Simplifications: the hole does not spin, a dropped star has no gravity of its own and stays in the plane of the disk, the jets are drawn rather than simulated, you hover instead of truly falling, the gas pattern is procedural, and colours are exposed for the eye rather than measured.

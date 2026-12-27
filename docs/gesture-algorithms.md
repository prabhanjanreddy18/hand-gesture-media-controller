# Gesture recognition

MediaPipe Tasks returns 21 hand landmarks, candidate categories and their scores. Both apps accept Open_Palm, Closed_Fist, Thumb_Up, Thumb_Down and Victory. Unmapped and low-scoring poses have no static action. Only an accepted static pose displays a category score.

## Motion

- The browser smooths x and y with an exponential moving average using 55% of the new sample. Hand loss or a gap over 500 ms clears the history.
- Swipes compare the wrist to its position within the last 350 ms. The default horizontal displacement is 15% of frame width. It must exceed 1.5 times the vertical displacement. Mirror mode reverses the horizontal direction. A 450 ms settling period limits duplicate seeks.

## Command filter

Static poses must persist for at least three observations and 180 ms. Swipes are transient events. A held command cannot fire again until another pose is accepted or a neutral state persists for 150 ms. Global cooldown defaults to 300 ms. Quick changes inside cooldown can be discarded.

Performance, physical gesture accuracy and generalization across people require separate measurements. A model score on one image is not a recognition accuracy benchmark.

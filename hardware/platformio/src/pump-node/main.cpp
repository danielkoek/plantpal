// Thin entry point — like Program.Main. All logic lives in App.
#include "App.h"

static App app;

void setup() { app.Setup(); }

void loop() { app.Loop(); }

## what and how

At the allotment:

Water pump:
Rougly 12v 8-10 amps
Will be a simple on/off shedule for watering the plants, it only needs to:
Keep time
Get activated on certain times, and turn off at certain time, schedule can be configured remotely
Monitor the voltage and amperage of the flow of power
Will drive a large pump (multiple amps) so we need to use an automotive relay.

Greenhouse:

We have an Marine Bilge Air Blower 270cfm 6amp at 12v, it can suck the air out of the greenhouse, it is mounted at the ceiling
We also have 6W small Ceiling Fans for ciruclation, the room is about 2.5 by 2.5 on the inside, and we can get multiple of them for optimal ventilation
I was also exploring using things like large computer fans or car radiator fans, to create aditional flow, at 12v to be optimal.
We want sensor data too. again all being able to be monitored remotely and ideally be able to overwwrite it (so maybe a RTC again)

I think it would be nice to setup a epaper display here too so we can see what is happening when at the allotment (my giving some insights, but not sure what)

At the allotment we will have a LORA repeater (using meshcore), it can rebroadcast the messages to the home location

We have 2 "big" solar panels(120W and 400w), one for the pump, one as a spare, these are 20amp 12v LFP batteries

We also have 3 small solar panels, 30w and INR21700-50E 5000mAh indivual batteries that can be wired in series or kept as single (eg I am thinking of putting the repeater on 2 single batteries with 1 solar panel, and maybe a computer fan for another solar panel etc)

Outstanding question, cable length within the greenhouse, what is the optimal thickness of cable etc.
At home:

Another meshcore repeater/sensor, to pick up the messages and a wifi client to be able to get those messages into HA/MQTT, so we can control them, i think it will have to be MQTT in the future since it would be nice to dispaly some of this metrics on a website (plantpal.ie)

I have both Seedstudio XIAO esp32s3 and NRF devices, i think of the S3 we can keep for the meshcore and the NRF devices might be good for other bits, but it can all be esp32 no bother, also have c3 and c6 modules

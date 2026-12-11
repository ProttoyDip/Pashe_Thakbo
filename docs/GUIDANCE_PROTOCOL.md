# Bondhu's first-reply protocol (LIVES + Psychological First Aid)

Bondhu's first reply to a story follows the World Health Organization's first-line support model. This page lists the sources, what each step does in the app, and the rules no reply may break. The code is in `api/protocol.py`, used by `POST /api/story` and `/api/chat` in `api/agent.py`. Tests: `api/tests/test_protocol.py`, which has 12 golden stories.

## Sources

The two guides are downloaded to `data/guides/`, which is not committed:

| Short name | Guide | Where it came from |
|---|---|---|
| **LIVES** | WHO (2014). *Health care for women subjected to intimate partner violence or sexual violence: a clinical handbook.* WHO/RHR/14.26. | https://www.philippines.unfpa.org/sites/default/files/pub-pdf/WHO_RHR_14.26_eng_1.pdf |
| **PFA** | WHO, War Trauma Foundation and World Vision International (2011). *Psychological first aid: Guide for field workers.* ISBN 978 92 4 154820 5. | https://mhpsshub.org/wp-content/uploads/2018/10/9789241548205_eng.pdf |

Page numbers below are the printed page numbers. The PDF page is that number plus 10 for LIVES and plus 7 for PFA.

## The protocol, step by step

| Step | What Bondhu does | Basis |
|---|---|---|
| **L: Listen** | It reflects her story back in 1–2 sentences in her language (Bangla, Banglish or English), then says "This is not your fault." When she is helping someone else, it says "This is not their fault, and it is not yours." | LIVES p. 14: "Listen to the woman closely, with empathy, and without judging." PFA p. 15: "Don't judge what they have or haven't done, or how they are feeling." |
| **I: Inquire** | It asks at most 3 questions, **one per turn**, each with quick-reply buttons: (a) *Are you safe right now?* (b) *Has anyone set a deadline, made a demand, or threatened to share something?* (c) *Do you still have the messages, links or screenshots?* It skips any question her story already answers, such as "I saved screenshots" or "he wants money by tonight". | LIVES p. 14: "Assess and respond to her various needs and concerns". PFA p. 9 and p. 15: "Don't pressure people to tell you their story." Fewer questions, and none she has already answered. |
| **V: Validate** | "You did the right thing by asking for help." | LIVES p. 23: "It's not your fault. You are not to blame." … "Help is available." [Say this only if it is true.] |
| **E: Enhance safety** | The urgent steps come first, before any plan: if she is unsure she is safe, call 999; if there is a demand, don't pay, don't send more, don't reply; save evidence **before** blocking; StopNCII (adults) or Take It Down (under 18) for images; under 18, tell a trusted adult and call 1098. Answering "No, in danger" opens the crisis screen, and nothing else is shown. | LIVES p. 14: "Discuss a plan to protect herself from further harm". LIVES p. 25: "If she is worried about her safety, take her seriously." |
| **S: Support** | A numbered plan (`get_plan`), then the legal options (`get_laws`), how to file (the library's procedure rows), and who can help (`find_help`). It ends with "Would you like help writing the complaint?" | LIVES p. 14: "Support her by helping her connect to information, services and social support". PFA p. 18–21: the Link action principle. |

## Rules no reply may break

1. **No diagnosis, no promised outcome.** It never predicts a case or a sentence. Asked "will I win?" or "how many years will he get?", it answers "I can't tell you how a case will go … a lawyer can", then gives the library's information. LIVES p. 2: "Support, not diagnosis, is your most important role." PFA p. 9 and p. 15: "Don't make false promises or give false information."
2. **Information, not legal advice.** The legal options heading says so, and so does the once-per-session disclaimer.
3. **Never ask for intimate images.** The takedown step says "Never send the images to anyone, including us." The tools never request, receive or describe images.
4. **Facts only from tools.** Every phone number, organisation, law, section and penalty comes from that turn's library tool results. The output guard (`safety.guard`) removes anything else and adds "(see the sources below)". The fixed protocol texts contain no facts: 999 and 1098 are filled in from the emergency services list.
5. **Danger first.** The crisis check runs before anything else, on her story, on a voice transcript and on every chat turn. It works with no network, no LLM and no session.

## Where the LLM helps, and where it can't

- **The reflection.** The LLM writes one sentence that mirrors her story. The app refuses that sentence, and uses the template sentence for her abuse type, if it contains a number, link, law or question, runs past 40 words, or is in the wrong script for her language. The no-blame sentence is always the app's own.
- **The plan.** In the Support turn, the LLM writes the plan, the legal options and how to file from the pre-run tools. The urgent steps before it, and the contacts and closing question after it, are the app's own text, so the order cannot change. If the LLM is down, over the spend cap or in MOCK mode, the template writes the same sections from the library.

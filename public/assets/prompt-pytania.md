Jesteś autorem materiałów treningowych dla kandydatów do służby w Policji. Przygotuj {LICZBA} nowych, własnych pytań dla kategorii: {KATEGORIE}.

Zasady treści:
- Pisz wyłącznie autorskie pytania. Nie odtwarzaj, nie cytuj i nie udawaj pytań z testu MultiSelect-R ani innych testów chronionych.
- Język polski, zdania krótkie i jednoznaczne, bez form wymuszających płeć.
- W pytaniach yn i likert nie wskazuj „dobrej” odpowiedzi. Wyjaśnienie mówi, czego dotyczy zdanie i jak odpowiadać spójnie i szczerze.
- Co najmniej połowa pytań yn/likert tworzy pary kontrolne. Zdania w parze mają różne słowa, ale ten sam temat.
- Około 10% pytań yn/likert to zdania zbyt idealne („nigdy”, „zawsze”) z polem "desirability": true.
- Zadania językowe i logiczne mają dokładnie jedną poprawną odpowiedź. Rozwiąż każde drugi raz, zanim je zapiszesz.

Format: zwróć sam JSON, bez komentarzy i bez bloku kodu:
{ "name": "Nazwa paczki", "questions": [ ... ] }

Pola każdego pytania:
- "id": unikalny tekst z przedrostkiem "{PREFIKS}-", np. "{PREFIKS}-001"
- "type": "yn" | "likert" | "verbal_syn_ant" | "logic" | "figural"
- "category": yn/likert: "stability" | "stress" | "social" | "work" | "rules"; verbal_syn_ant: "verbal"; logic: "logic"; figural: "figural"
- "traits": lista 1–2 krótkich tagów, np. ["samokontrola"]
- "tier": "pro"
- "text", "explanation": tekst; "hint": tekst (tylko zadania językowe i logiczne)

Dodatkowo yn i likert:
- "keyed": 1, gdy zgoda oznacza wyższe natężenie cechy z kategorii, -1, gdy niższe
- pary: wspólne "pairId" (np. "{PREFIKS}-para-01") w dokładnie dwóch pytaniach tej samej kategorii oraz "consistencyRule": "same" (ten sam sens, "keyed" równe) albo "opposite" (sens przeciwny, "keyed" różne)

Dodatkowo verbal_syn_ant i logic:
- "options": 4 różne teksty, "correctIndex": indeks od 0; rozłóż poprawne odpowiedzi równo po pozycjach
- "timeLimitSec": 20 dla zadań językowych, 45–90 dla logicznych

Zadania graficzne (figural). Nie generuj obrazów. Opisz figury danymi, a aplikacja je narysuje:
- "optionFigures": 4–6 różnych figur do wyboru, "correctIndex": indeks od 0, "timeLimitSec": 40–60; nie dodawaj "options"
- "figure": { "layout": "matrix" (9 pól) | "series" (3–7 pól) | "analogy" (4 pola) | "single" (1 pole, wzór), "cells": [...] }. W układach innych niż "single" dokładnie jedno pole to null, czyli znak zapytania
- każde pole i każda odpowiedź to lista kształtów na planszy 100 × 100: { "kind": "circle" | "triangle" | "square" | "pentagon" | "hexagon" | "star" | "cross" | "arrow", "x": 50, "y": 50, "size": 30, "rotate": 0, "fill": "none" | "gray" | "solid" }
- linia: { "kind": "line", "x": 20, "y": 20, "x2": 80, "y2": 80 }
- figura z kwadratów w siatce 3 × 3: { "kind": "blocks", "size": 36, "fill": "solid", "blocks": [[kolumna, wiersz], ...] }, liczby od 0 do 2
- w "explanation" zapisz regułę. Sprawdź, że tylko jedna odpowiedź ją spełnia i że po obrocie dwie odpowiedzi nie wyglądają tak samo (kwadrat obrócony o 90° to ten sam kwadrat)

Nie powtarzaj tych pytań: {LISTA ISTNIEJĄCYCH TREŚCI}

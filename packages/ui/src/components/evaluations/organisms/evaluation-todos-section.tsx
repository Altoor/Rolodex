import { Plus, X } from "lucide-react";
import {
  AccordionItem,
  AccordionPanel,
  AccordionTrigger,
} from "#components/ui/accordion";
import { Badge } from "#components/ui/badge";
import { Button } from "#components/ui/button";
import { CheckboxField } from "#components/ui/checkbox-field";
import { Input } from "#components/ui/input";
import type { EvaluationFormState, TodoDraft } from "../evaluation-types";

interface EvaluationTodosSectionProps {
  form: EvaluationFormState;
  onChange: <K extends keyof EvaluationFormState>(
    key: K,
    value: EvaluationFormState[K],
  ) => void;
}

export function EvaluationTodosSection({
  form,
  onChange,
}: EvaluationTodosSectionProps) {
  function updateTodo(index: number, patch: Partial<TodoDraft>) {
    onChange(
      "todos",
      form.todos.map((todo, todoIndex) =>
        todoIndex === index ? { ...todo, ...patch } : todo,
      ),
    );
  }

  return (
    <AccordionItem value="todos">
      <AccordionTrigger>
        <span className="flex items-center gap-2">
          Todo override
          <Badge variant="secondary">{form.todos.length}</Badge>
        </span>
      </AccordionTrigger>
      <AccordionPanel className="flex flex-col gap-3 pb-3">
        <p className="text-xs text-muted-foreground">
          These todos are added to the initial state as{" "}
          <code>{"{{todos}}"}</code>. Use <code>{"{{todos.0.name}}"}</code> in a
          template.
        </p>
        {form.todos.map((todo, index) => (
          <div
            key={index}
            className="flex flex-col gap-2 rounded-md border p-2"
          >
            <div className="flex items-center gap-2">
              <Input
                value={todo.name}
                onChange={(event) =>
                  updateTodo(index, { name: event.target.value })
                }
                placeholder="Todo name"
              />
              <Button
                variant="ghost"
                size="sm"
                onClick={() =>
                  onChange(
                    "todos",
                    form.todos.filter(
                      (_item, todoIndex) => todoIndex !== index,
                    ),
                  )
                }
                aria-label="Remove todo"
              >
                <X />
              </Button>
            </div>
            <Input
              value={todo.description}
              onChange={(event) =>
                updateTodo(index, {
                  description: event.target.value,
                })
              }
              placeholder="Description (optional)"
            />
            <div className="flex flex-wrap items-center gap-3">
              <CheckboxField
                label="Done"
                checked={todo.done}
                onCheckedChange={(done) => updateTodo(index, { done })}
              />
              <label className="flex items-center gap-2 text-xs text-muted-foreground">
                Due
                <Input
                  type="datetime-local"
                  value={todo.doByDate}
                  onChange={(event) =>
                    updateTodo(index, { doByDate: event.target.value })
                  }
                  className="w-auto"
                />
              </label>
            </div>
          </div>
        ))}
        <Button
          variant="outline"
          size="sm"
          onClick={() =>
            onChange("todos", [
              ...form.todos,
              {
                name: "",
                description: "",
                done: false,
                doByDate: "",
              },
            ])
          }
        >
          <Plus />
          Add todo
        </Button>
      </AccordionPanel>
    </AccordionItem>
  );
}
